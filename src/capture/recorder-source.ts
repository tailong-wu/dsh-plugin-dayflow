/**
 * The Swift source of the ScreenCaptureKit recorder, embedded as text.
 *
 * 0.14.0 records native video: one continuous `SCStream` feeds an
 * `AVAssetWriter` H.264 mp4 that is cut into segments, and the same stream also
 * supplies the JPEG frames the capture engine already stores. The helper runs
 * as a long-lived child process and reports JSON lines on stdout; the Node side
 * lives in `capture/recorder.ts`, which compiles this text lazily with `swiftc`
 * and parses those events.
 *
 * Events on stdout, one JSON object per line:
 * - `state`: locked, displayAsleep, idleSeconds, frontmost app (bundle id, name,
 *   and window title when the system exposes it), whether a segment is open,
 *   and the gate reason when paused. Emitted once a second.
 * - `frame`: the path of a newly written JPEG, its capture instant in epoch
 *   milliseconds, its pixel size, and its 9x8 grayscale dHash.
 * - `segment`: the path, start/end instants, and byte size of a finished mp4.
 * - `error`: a stable code (`permission_denied`, `capture_failed`,
 *   `write_failed`, `stream_stopped`) plus a human-readable message.
 *
 * The privacy gate runs in the helper, once a second: no frames and no video
 * are written while the screen is locked, the display is asleep, input has been
 * idle for `--idle-seconds`, or the frontmost app matches a `--pause-apps`
 * pattern. The user's own pause switch arrives out of band as a signal — SIGUSR1
 * pauses, SIGUSR2 resumes — and pauses the same gate immediately: the open
 * segment is finalized, no frames or video are written for the paused span, and
 * a resume opens a new segment. The stream keeps running, so a resume costs no
 * re-permission.
 *
 * Layout: video segments are written as
 * `<videos-dir>/<day>/<startMs>-<endMs>.mp4`, frames as
 * `<frames-dir>/<day>/<capturedAtMs>-<dhash>.jpg`. A day runs 04:00 to 04:00
 * local time, matching the plugin's Dayflow day. The stream is configured at
 * the main display's point size, so a 2x display records at 1x (2048x1152 for a
 * 4096x2304 panel); a width above 4096 (the H.264 limit) is scaled down, and a
 * JPEG wider than 1920 is scaled down.
 *
 * Arguments: `--frames-dir`, `--videos-dir`, `--segment-seconds`,
 * `--frame-interval` (seconds between JPEGs), `--fps` (stream frame rate),
 * `--idle-seconds` (0 disables the idle gate), `--pause-apps` (comma-separated
 * bundle ids or display-name substrings). SIGTERM/SIGINT finish the open segment
 * and exit 0; SIGUSR1 pauses (finishing the open segment) and SIGUSR2 resumes.
 * @module dsh-plugin-dayflow/capture/recorder-source
 */

/** The recorder's Swift source, compiled lazily into a private binary. */
export const RECORDER_SOURCE = String.raw`// Dayflow native recorder: segmented ScreenCaptureKit video, JPEG keyframes
// with dHashes, and a privacy gate, reporting JSON lines on stdout.
import AppKit
import AVFoundation
import CoreGraphics
import CoreMedia
import CoreVideo
import Foundation
import ScreenCaptureKit

// MARK: - JSON output

let outputHandle = FileHandle.standardOutput
let errorHandle = FileHandle.standardError

func jsonEscaped(_ value: String) -> String {
    var out = ""
    for scalar in value.unicodeScalars {
        switch scalar {
        case "\"": out += "\\\""
        case "\\": out += "\\\\"
        case "\n": out += "\\n"
        case "\r": out += "\\r"
        case "\t": out += "\\t"
        default:
            if scalar.value < 0x20 {
                out += String(format: "\\u%04x", scalar.value)
            } else {
                out.unicodeScalars.append(scalar)
            }
        }
    }
    return out
}

func jsonString(_ value: String) -> String {
    return "\"" + jsonEscaped(value) + "\""
}

func emitJSON(_ body: String) {
    let line = "{" + body + "}\n"
    if let data = line.data(using: .utf8) {
        outputHandle.write(data)
    }
}

func emitError(code: String, message: String) {
    emitJSON("\"event\":\"error\",\"code\":\(jsonString(code)),\"message\":\(jsonString(message))")
}

func fail(_ message: String, status: Int32) -> Never {
    errorHandle.write((message + "\n").data(using: .utf8)!)
    exit(status)
}

// MARK: - Arguments

struct Options {
    var framesDirectory: String
    var videosDirectory: String
    var segmentSeconds: Double
    var frameInterval: Double
    var framesPerSecond: Double
    var idleSeconds: Double
    var pauseApps: [String]
}

func parseOptions() -> Options {
    let args = Array(CommandLine.arguments.dropFirst())
    var values: [String: String] = [:]
    var index = 0
    while index < args.count {
        let key = args[index]
        guard key.hasPrefix("--") else { fail("unexpected argument \(key)", status: 2) }
        guard index + 1 < args.count else { fail("missing value for \(key)", status: 2) }
        values[key] = args[index + 1]
        index += 2
    }
    guard let frames = values["--frames-dir"], !frames.isEmpty else {
        fail("--frames-dir is required", status: 2)
    }
    guard let videos = values["--videos-dir"], !videos.isEmpty else {
        fail("--videos-dir is required", status: 2)
    }
    let segment = Double(values["--segment-seconds"] ?? "60") ?? 60
    let interval = Double(values["--frame-interval"] ?? "0.5") ?? 0.5
    let fps = Double(values["--fps"] ?? "2") ?? 2
    let idle = Double(values["--idle-seconds"] ?? "120") ?? 120
    let pause = (values["--pause-apps"] ?? "")
        .split(separator: ",")
        .map { $0.trimmingCharacters(in: .whitespaces) }
        .filter { !$0.isEmpty }
    return Options(
        framesDirectory: frames,
        videosDirectory: videos,
        segmentSeconds: max(1, segment),
        frameInterval: max(0.02, interval),
        framesPerSecond: min(max(fps, 0.5), 60),
        idleSeconds: max(0, idle),
        pauseApps: pause
    )
}

// MARK: - Time and day keys

func epochMilliseconds(_ date: Date) -> Int {
    return Int((date.timeIntervalSince1970 * 1000).rounded())
}

let dayFormatter: DateFormatter = {
    let formatter = DateFormatter()
    formatter.locale = Locale(identifier: "en_US_POSIX")
    formatter.calendar = Calendar(identifier: .gregorian)
    formatter.timeZone = TimeZone.current
    formatter.dateFormat = "yyyy-MM-dd"
    return formatter
}()

/// The Dayflow day containing the instant: a day runs 04:00 to 04:00 local time.
func dayKey(_ date: Date) -> String {
    let calendar = Calendar.current
    let hour = calendar.component(.hour, from: date)
    let target = hour < 4 ? (calendar.date(byAdding: .day, value: -1, to: date) ?? date) : date
    return dayFormatter.string(from: target)
}

// MARK: - System probes

func currentIdleSeconds() -> Double {
    guard let anyInput = CGEventType(rawValue: UInt32.max) else { return 0 }
    let idle = CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: anyInput)
    return idle.isFinite && idle >= 0 ? idle : 0
}

func sessionIsLocked() -> Bool {
    guard let info = CGSessionCopyCurrentDictionary() as? [String: Any] else { return false }
    let onConsole = info["kCGSSessionOnConsoleKey"] as? Bool ?? true
    let loginDone = info["kCGSessionLoginDoneKey"] as? Bool ?? true
    let screenLocked = info["CGSSessionScreenIsLocked"] as? Bool ?? false
    return screenLocked || !onConsole || !loginDone
}

func displayIsAsleep() -> Bool {
    return CGDisplayIsAsleep(CGMainDisplayID()) != 0
}

struct AppInfo {
    var bundleId: String?
    var name: String?
}

func frontmostAppInfo() -> (AppInfo, pid_t?) {
    guard let app = NSWorkspace.shared.frontmostApplication else { return (AppInfo(), nil) }
    return (AppInfo(bundleId: app.bundleIdentifier, name: app.localizedName), app.processIdentifier)
}

func focusedWindowTitle(pid: pid_t) -> String? {
    let options: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
    guard let windows = CGWindowListCopyWindowInfo(options, kCGNullWindowID) as? [[String: Any]] else {
        return nil
    }
    for window in windows {
        let ownerPid = (window[kCGWindowOwnerPID as String] as? NSNumber)?.int32Value
        if ownerPid == nil || ownerPid! != pid { continue }
        if let layer = window[kCGWindowLayer as String] as? NSNumber, layer.intValue != 0 { continue }
        if let name = window[kCGWindowName as String] as? String, !name.isEmpty { return name }
    }
    return nil
}

/// A pause pattern is an exact bundle id or a case-insensitive name substring.
func matchingPausePattern(_ app: AppInfo, _ patterns: [String]) -> String? {
    if let bundle = app.bundleId {
        for pattern in patterns where pattern == bundle { return pattern }
    }
    guard let name = app.name?.lowercased(), !name.isEmpty else { return nil }
    for pattern in patterns {
        let lowered = pattern.lowercased()
        if !lowered.isEmpty && name.contains(lowered) { return pattern }
    }
    return nil
}

// MARK: - Gate state

struct GateState {
    var locked: Bool
    var displayAsleep: Bool
    var idleSeconds: Double
    var app: AppInfo
    var windowTitle: String?
    var reason: String?
}

func currentGateState(_ options: Options) -> GateState {
    let (app, pid) = frontmostAppInfo()
    let locked = sessionIsLocked()
    let asleep = displayIsAsleep()
    let idle = currentIdleSeconds()
    let title = pid.flatMap { focusedWindowTitle(pid: $0) }
    var reason: String?
    if locked {
        reason = "locked"
    } else if asleep {
        reason = "display-asleep"
    } else if options.idleSeconds > 0 && idle >= options.idleSeconds {
        reason = "idle"
    } else if let matched = matchingPausePattern(app, options.pauseApps) {
        _ = matched
        reason = "paused-app"
    }
    return GateState(
        locked: locked,
        displayAsleep: asleep,
        idleSeconds: idle,
        app: app,
        windowTitle: title,
        reason: reason
    )
}

func emitState(_ gate: GateState, recording: Bool, userPaused: Bool) {
    var parts: [String] = []
    parts.append("\"event\":\"state\"")
    parts.append("\"locked\":\(gate.locked)")
    parts.append("\"displayAsleep\":\(gate.displayAsleep)")
    parts.append("\"idleSeconds\":\(Int(gate.idleSeconds.rounded()))")
    var appParts: [String] = []
    if let bundle = gate.app.bundleId, !bundle.isEmpty {
        appParts.append("\"bundleId\":" + jsonString(bundle))
    }
    if let name = gate.app.name, !name.isEmpty {
        appParts.append("\"name\":" + jsonString(name))
    }
    if let title = gate.windowTitle, !title.isEmpty {
        appParts.append("\"windowTitle\":" + jsonString(title))
    }
    parts.append("\"app\":{" + appParts.joined(separator: ",") + "}")
    parts.append("\"recording\":\(recording)")
    parts.append("\"userPaused\":\(userPaused)")
    if let reason = gate.reason {
        parts.append("\"reason\":" + jsonString(reason))
    } else if userPaused {
        parts.append("\"reason\":\"user-pause\"")
    }
    emitJSON(parts.joined(separator: ","))
}

// MARK: - dHash

func dhashHex(_ image: CGImage) -> String? {
    let columns = 9
    let rows = 8
    let bytesPerRow = 16
    var pixels = [UInt8](repeating: 0, count: bytesPerRow * rows)
    let drawn = pixels.withUnsafeMutableBytes { (buffer: UnsafeMutableRawBufferPointer) -> Bool in
        guard let context = CGContext(
            data: buffer.baseAddress,
            width: columns,
            height: rows,
            bitsPerComponent: 8,
            bytesPerRow: bytesPerRow,
            space: CGColorSpaceCreateDeviceGray(),
            bitmapInfo: CGImageAlphaInfo.none.rawValue
        ) else { return false }
        context.interpolationQuality = .high
        context.draw(image, in: CGRect(x: 0, y: 0, width: CGFloat(columns), height: CGFloat(rows)))
        return true
    }
    guard drawn else { return nil }
    var bits: UInt64 = 0
    for row in 0..<rows {
        let base = row * bytesPerRow
        for column in 0..<(columns - 1) {
            bits <<= 1
            if pixels[base + column] > pixels[base + column + 1] {
                bits |= 1
            }
        }
    }
    let hex = String(bits, radix: 16)
    return String(repeating: "0", count: 16 - hex.count) + hex
}

func scaledImage(_ image: CGImage, maxWidth: Int) -> CGImage? {
    if image.width <= maxWidth { return image }
    let ratio = Double(maxWidth) / Double(image.width)
    let width = maxWidth
    let height = max(1, Int((Double(image.height) * ratio).rounded()))
    guard let context = CGContext(
        data: nil,
        width: width,
        height: height,
        bitsPerComponent: 8,
        bytesPerRow: 0,
        space: CGColorSpaceCreateDeviceRGB(),
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    ) else { return nil }
    context.interpolationQuality = .high
    context.draw(image, in: CGRect(x: 0, y: 0, width: CGFloat(width), height: CGFloat(height)))
    return context.makeImage()
}

// MARK: - JPEG frames

/// The most pixels wide a stored JPEG may be; a 6K capture is scaled down.
let maximumFrameWidth = 1920

final class FrameWriter {
    private let options: Options
    private let context = CIContext(options: [.useSoftwareRenderer: false])
    private let fileManager = FileManager.default
    private var lastWrittenAt: Double = -.greatestFiniteMagnitude

    init(options: Options) {
        self.options = options
    }

    /// Write one JPEG from a sample's pixel buffer when the interval has elapsed.
    func maybeWriteFrame(pixelBuffer: CVPixelBuffer, at date: Date, recording: Bool) {
        guard recording else { return }
        let seconds = date.timeIntervalSinceReferenceDate
        if seconds - lastWrittenAt < options.frameInterval { return }
        lastWrittenAt = seconds
        let source = CIImage(cvPixelBuffer: pixelBuffer)
        guard let image = context.createCGImage(source, from: source.extent) else { return }
        guard let scaled = scaledImage(image, maxWidth: maximumFrameWidth) else { return }
        guard let hash = dhashHex(scaled) else { return }
        let bitmap = NSBitmapImageRep(cgImage: scaled)
        guard let data = bitmap.representation(using: .jpeg, properties: [.compressionFactor: 0.7]) else { return }
        let capturedAt = epochMilliseconds(date)
        let directory = options.framesDirectory + "/" + dayKey(date)
        try? fileManager.createDirectory(
            atPath: directory,
            withIntermediateDirectories: true,
            attributes: [.posixPermissions: 0o700]
        )
        let path = directory + "/\(capturedAt)-\(hash).jpg"
        do {
            try data.write(to: URL(fileURLWithPath: path), options: .atomic)
            try? fileManager.setAttributes([.posixPermissions: 0o600], ofItemAtPath: path)
        } catch {
            return
        }
        emitJSON(
            "\"event\":\"frame\",\"path\":\(jsonString(path)),\"capturedAt\":\(capturedAt),"
            + "\"width\":\(scaled.width),\"height\":\(scaled.height),\"hash\":\(jsonString(hash))"
        )
    }
}

// MARK: - Video segments

enum RecorderError: Error {
    case failed(String)
}

final class Segment {
    let startDate: Date
    let day: String
    private let writer: AVAssetWriter
    private let input: AVAssetWriterInput
    private let temporaryPath: String
    private let videosDirectory: String
    private var sessionStarted = false

    /// Open one segment writer for a display-sized H.264 mp4.
    init(width: Int, height: Int, options: Options, date: Date) throws {
        self.startDate = date
        self.day = dayKey(date)
        self.videosDirectory = options.videosDirectory
        let directory = options.videosDirectory + "/" + day
        try FileManager.default.createDirectory(
            atPath: directory,
            withIntermediateDirectories: true,
            attributes: [.posixPermissions: 0o700]
        )
        let startAt = epochMilliseconds(date)
        self.temporaryPath = directory + "/.segment-\(startAt)-\(UUID().uuidString).mp4"
        self.writer = try AVAssetWriter(outputURL: URL(fileURLWithPath: temporaryPath), fileType: .mp4)
        let settings: [String: Any] = [
            AVVideoCodecKey: AVVideoCodecType.h264,
            AVVideoWidthKey: width,
            AVVideoHeightKey: height,
        ]
        self.input = AVAssetWriterInput(mediaType: .video, outputSettings: settings)
        self.input.expectsMediaDataInRealTime = true
        guard writer.canAdd(input) else {
            throw RecorderError.failed("cannot add the video input")
        }
        writer.add(input)
        guard writer.startWriting() else {
            throw RecorderError.failed("could not start the video writer: \(String(describing: writer.error))")
        }
    }

    /// Append a sample, starting the segment's timeline at its first timestamp.
    func append(_ sampleBuffer: CMSampleBuffer) {
        if !sessionStarted {
            writer.startSession(atSourceTime: CMSampleBufferGetPresentationTimeStamp(sampleBuffer))
            sessionStarted = true
        }
        if input.isReadyForMoreMediaData {
            input.append(sampleBuffer)
        }
    }

    /// Finish the file, move it to its start-end name, and report it.
    func finish(at date: Date) -> (path: String, startAt: Int, endAt: Int, bytes: Int)? {
        input.markAsFinished()
        let semaphore = DispatchSemaphore(value: 0)
        writer.finishWriting { semaphore.signal() }
        semaphore.wait()
        guard writer.status == .completed else {
            try? FileManager.default.removeItem(atPath: temporaryPath)
            emitError(code: "write_failed", message: "video segment did not complete: \(String(describing: writer.error))")
            return nil
        }
        let startAt = epochMilliseconds(startDate)
        let endAt = epochMilliseconds(date)
        let finalPath = videosDirectory + "/" + day + "/\(startAt)-\(endAt).mp4"
        do {
            try? FileManager.default.removeItem(atPath: finalPath)
            try FileManager.default.moveItem(atPath: temporaryPath, toPath: finalPath)
            try? FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: finalPath)
        } catch {
            emitError(code: "write_failed", message: "could not move the video segment: \(error.localizedDescription)")
            return nil
        }
        let size = (try? FileManager.default.attributesOfItem(atPath: finalPath)[.size] as? NSNumber)??.intValue ?? 0
        return (finalPath, startAt, endAt, size)
    }
}

// MARK: - Recorder

/// H.264 accepts at most 4096 pixels wide; a wider display is scaled down evenly.
func videoDimensions(width: Int, height: Int) -> (width: Int, height: Int) {
    let maximumWidth = 4096
    var targetWidth = min(max(2, width), maximumWidth)
    var targetHeight = max(2, Int((Double(height) * Double(targetWidth) / Double(max(1, width))).rounded()))
    if targetWidth % 2 != 0 { targetWidth -= 1 }
    if targetHeight % 2 != 0 { targetHeight -= 1 }
    targetHeight = max(2, targetHeight)
    return (targetWidth, targetHeight)
}

final class Recorder: NSObject, SCStreamOutput, SCStreamDelegate {
    private let options: Options
    private let frameWriter: FrameWriter
    private let sampleQueue = DispatchQueue(label: "dayflow.recorder.samples")
    private let gateQueue = DispatchQueue(label: "dayflow.recorder.gate")
    private let stateLock = NSLock()

    private var stream: SCStream?
    private var streamWidth = 0
    private var streamHeight = 0
    private var segment: Segment?
    private var paused = true
    /// The user's own pause switch, delivered as SIGUSR1/SIGUSR2.
    private var userPaused = false
    private var gate = GateState(locked: false, displayAsleep: false, idleSeconds: 0, app: AppInfo(), windowTitle: nil, reason: nil)
    private var recording = false
    private var terminating = false
    private var timer: DispatchSourceTimer?
    private var lastSegmentFailureAt: Date?

    init(options: Options) {
        self.options = options
        self.frameWriter = FrameWriter(options: options)
        super.init()
    }

    /// Resolve the main display, start the stream, and arm the gate timer.
    func run() -> Never {
        prepareDirectories()
        let display = try? mainDisplay()
        guard let display else {
            emitError(code: "capture_failed", message: "no shareable display is available")
            exit(3)
        }
        let dimensions = videoDimensions(width: display.width, height: display.height)
        streamWidth = dimensions.width
        streamHeight = dimensions.height
        do {
            try startStream(display: display)
        } catch let error as RecorderError {
            switch error {
            case .failed(let message):
                let code = message.contains("declined") || message.contains("denied") ? "permission_denied" : "capture_failed"
                emitError(code: code, message: message)
            }
            exit(4)
        } catch {
            emitError(code: "capture_failed", message: "could not start capture: \(error.localizedDescription)")
            exit(4)
        }

        let source = DispatchSource.makeTimerSource(queue: gateQueue)
        source.schedule(deadline: .now(), repeating: .seconds(1))
        source.setEventHandler { [weak self] in self?.gateTick() }
        source.resume()
        timer = source
        dispatchMain()
    }

    private func prepareDirectories() {
        let fileManager = FileManager.default
        try? fileManager.createDirectory(
            atPath: options.framesDirectory,
            withIntermediateDirectories: true,
            attributes: [.posixPermissions: 0o700]
        )
        try? fileManager.createDirectory(
            atPath: options.videosDirectory,
            withIntermediateDirectories: true,
            attributes: [.posixPermissions: 0o700]
        )
    }

    private func shareableContent() -> SCShareableContent? {
        var content: SCShareableContent?
        var failure: Error?
        let semaphore = DispatchSemaphore(value: 0)
        SCShareableContent.getExcludingDesktopWindows(false, onScreenWindowsOnly: false) { value, error in
            content = value
            failure = error
            semaphore.signal()
        }
        semaphore.wait()
        if let failure {
            let nsError = failure as NSError
            let denied = nsError.code == -3801 || nsError.code == -3805
            emitError(
                code: denied ? "permission_denied" : "capture_failed",
                message: "sharing content is unavailable: \(failure.localizedDescription) (code \(nsError.code))"
            )
        }
        return content
    }

    private func mainDisplay() throws -> SCDisplay {
        guard let content = shareableContent(), !content.displays.isEmpty else {
            throw RecorderError.failed("ScreenCaptureKit returned no displays")
        }
        let mainID = CGMainDisplayID()
        if let main = content.displays.first(where: { $0.displayID == mainID }) {
            return main
        }
        return content.displays[0]
    }

    private func startStream(display: SCDisplay) throws {
        let filter = SCContentFilter(display: display, excludingWindows: [])
        let configuration = SCStreamConfiguration()
        configuration.width = streamWidth
        configuration.height = streamHeight
        configuration.minimumFrameInterval = CMTime(seconds: 1.0 / options.framesPerSecond, preferredTimescale: 600)
        configuration.pixelFormat = kCVPixelFormatType_32BGRA
        configuration.showsCursor = true
        configuration.capturesAudio = false
        let stream = SCStream(filter: filter, configuration: configuration, delegate: self)
        try stream.addStreamOutput(self, type: .screen, sampleHandlerQueue: sampleQueue)
        var startError: Error?
        let started = DispatchSemaphore(value: 0)
        stream.startCapture { error in
            startError = error
            started.signal()
        }
        started.wait()
        if let startError {
            let nsError = startError as NSError
            let denied = nsError.code == -3801 || nsError.code == -3805
            throw RecorderError.failed(
                denied
                    ? "Screen Recording permission was denied"
                    : "starting the stream failed: \(startError.localizedDescription) (code \(nsError.code))"
            )
        }
        self.stream = stream
    }

    private func gateTick() {
        guard !terminating else { return }
        let state = currentGateState(options)
        let active = sampleQueue.sync { () -> Bool in
            self.gate = state
            // The user's pause is a gate of its own: it stops exactly like an
            // idle/locked/paused-app moment, finalizing the open segment.
            if state.reason != nil || self.userPaused {
                self.paused = true
                self.finishSegment()
                self.recording = false
            } else {
                self.paused = false
                self.recording = true
            }
            return self.recording
        }
        emitState(state, recording: active, userPaused: userPaused)
    }

    /// Apply the user's pause switch immediately (from the SIGUSR1/SIGUSR2 source).
    ///
    /// The sample queue owns the segment, so the switch and the current segment
    /// are handled on it; the next gate tick emits the state line and, after a
    /// resume, reopens a segment on the next sample.
    func setUserPaused(_ value: Bool) {
        stateLock.lock()
        let terminatingNow = terminating
        stateLock.unlock()
        if terminatingNow { return }
        sampleQueue.sync {
            if self.userPaused == value { return }
            self.userPaused = value
            if value {
                self.paused = true
                self.finishSegment()
                self.recording = false
            }
        }
        gateQueue.async { [weak self] in self?.gateTick() }
    }

    /// Finish the open segment on the sample queue; safe to call when none is open.
    private func finishSegment() {
        guard let current = segment else { return }
        segment = nil
        guard let finished = current.finish(at: Date()) else { return }
        emitJSON(
            "\"event\":\"segment\",\"path\":\(jsonString(finished.path)),\"startAt\":\(finished.startAt),"
            + "\"endAt\":\(finished.endAt),\"bytes\":\(finished.bytes)"
        )
    }

    /// Stop capture, flush the open segment, and exit 0 for a graceful SIGTERM.
    func shutdown() {
        stateLock.lock()
        if terminating {
            stateLock.unlock()
            return
        }
        terminating = true
        stateLock.unlock()
        timer?.cancel()
        timer = nil
        stream?.stopCapture { _ in }
        stream = nil
        sampleQueue.sync {
            finishSegment()
            paused = true
            recording = false
        }
        emitState(gate, recording: false, userPaused: userPaused)
        exit(0)
    }

    // MARK: SCStreamOutput

    func stream(_ stream: SCStream, didOutputSampleBuffer sampleBuffer: CMSampleBuffer, of type: SCStreamOutputType) {
        if terminating || paused { return }
        guard type == .screen, CMSampleBufferDataIsReady(sampleBuffer) else { return }
        let date = Date()
        if let current = segment, date.timeIntervalSince(current.startDate) >= options.segmentSeconds {
            finishSegment()
        }
        if segment == nil {
            do {
                segment = try Segment(width: streamWidth, height: streamHeight, options: options, date: date)
            } catch {
                let now = Date()
                if lastSegmentFailureAt == nil || now.timeIntervalSince(lastSegmentFailureAt!) >= 60 {
                    lastSegmentFailureAt = now
                    emitError(code: "write_failed", message: "could not open a video segment: \(error)")
                }
                return
            }
        }
        segment?.append(sampleBuffer)
        if let pixelBuffer = CMSampleBufferGetImageBuffer(sampleBuffer) {
            frameWriter.maybeWriteFrame(pixelBuffer: pixelBuffer, at: date, recording: !paused)
        }
        recording = true
    }

    // MARK: SCStreamDelegate

    func stream(_ stream: SCStream, didStopWithError error: Error) {
        let nsError = error as NSError
        emitError(code: "stream_stopped", message: "the stream stopped: \(error.localizedDescription) (code \(nsError.code))")
        guard !terminating else { return }
        gateQueue.async { [weak self] in
            guard let self else { return }
            self.sampleQueue.sync {
                self.finishSegment()
                self.recording = false
                self.paused = true
            }
            self.gateQueue.asyncAfter(deadline: .now() + 2) { [weak self] in
                self?.restartStream()
            }
        }
    }

    private func restartStream() {
        guard !terminating else { return }
        guard let display = try? mainDisplay() else {
            gateQueue.asyncAfter(deadline: .now() + 5) { [weak self] in self?.restartStream() }
            return
        }
        do {
            try startStream(display: display)
        } catch {
            emitError(code: "capture_failed", message: "could not restart capture: \(error.localizedDescription)")
            gateQueue.asyncAfter(deadline: .now() + 5) { [weak self] in self?.restartStream() }
        }
    }
}

// MARK: - Entry point

let options = parseOptions()
let recorder = Recorder(options: options)

signal(SIGTERM, SIG_IGN)
signal(SIGINT, SIG_IGN)
signal(SIGUSR1, SIG_IGN)
signal(SIGUSR2, SIG_IGN)
let signalQueue = DispatchQueue(label: "dayflow.recorder.signals")
let termSource = DispatchSource.makeSignalSource(signal: SIGTERM, queue: signalQueue)
termSource.setEventHandler { recorder.shutdown() }
termSource.resume()
let interruptSource = DispatchSource.makeSignalSource(signal: SIGINT, queue: signalQueue)
interruptSource.setEventHandler { recorder.shutdown() }
interruptSource.resume()
// The user's pause switch (delivered by the Node provider): SIGUSR1 pauses and
// finalizes the open segment, SIGUSR2 resumes and opens a new one on the next
// sample. The handlers are installed before any output is written, so the
// provider can trust its first stdout line as proof they are live.
let pauseSource = DispatchSource.makeSignalSource(signal: SIGUSR1, queue: signalQueue)
pauseSource.setEventHandler { recorder.setUserPaused(true) }
pauseSource.resume()
let resumeSource = DispatchSource.makeSignalSource(signal: SIGUSR2, queue: signalQueue)
resumeSource.setEventHandler { recorder.setUserPaused(false) }
resumeSource.resume()

recorder.run()
`;
