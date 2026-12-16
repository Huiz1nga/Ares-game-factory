import SwiftUI
import AVFoundation
import WebKit
import UIKit

struct ShareSheet: UIViewControllerRepresentable {
    let file: ShareFile
    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: [file.url], applicationActivities: nil)
    }
    func updateUIViewController(_ view: UIActivityViewController, context: Context) {}
}

final class LoopSurface: UIView {
    override class var layerClass: AnyClass { AVPlayerLayer.self }
    private let queue = AVQueuePlayer()
    private var looper: AVPlayerLooper?
    private var current: Int?
    func configure(_ number: Int, active: Bool) {
        guard let screen = layer as? AVPlayerLayer else { return }
        if number != current {
            releaseClip()
            guard let url = try? Assets.url("clip-\(number).mp4") else { return }
            current = number
            screen.videoGravity = .resizeAspect
            screen.player = queue
            queue.isMuted = true
            looper = AVPlayerLooper(player: queue, templateItem: AVPlayerItem(url: url))
        }
        if active { queue.play() } else { queue.pause() }
    }
    func releaseClip() {
        queue.pause()
        looper?.disableLooping()
        looper = nil
        queue.removeAllItems()
        (layer as? AVPlayerLayer)?.player = nil
        current = nil
    }
}

struct Reel: UIViewRepresentable {
    let number: Int
    let active: Bool
    func makeUIView(context: Context) -> LoopSurface { LoopSurface() }
    func updateUIView(_ view: LoopSurface, context: Context) {
        view.configure(number, active: active)
    }
    static func dismantleUIView(_ view: LoopSurface, coordinator: ()) { view.releaseClip() }
}

enum LocalPage: Hashable {
    case bench, game(Recipe)
    var title: String {
        switch self {
        case .bench: return "画面实测"
        case .game(let r): return r.title + " · 网页版"
        }
    }
    func html() throws -> String {
        switch self {
        case .bench: return try Assets.string("Studio.html")
        case .game(let r): return try r.standalone()
        }
    }
}

struct LocalBrowser: UIViewRepresentable {
    let page: LocalPage
    @Binding var share: ShareFile?
    @Binding var error: String?
    func makeCoordinator() -> Coordinator { Coordinator(share: $share, error: $error) }
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.defaultWebpagePreferences.allowsContentJavaScript = true
        config.preferences.javaScriptCanOpenWindowsAutomatically = false
        let view = WKWebView(frame: .zero, configuration: config)
        view.isOpaque = false
        view.backgroundColor = UIColor(red: 0.05, green: 0.09, blue: 0.12, alpha: 1)
        view.navigationDelegate = context.coordinator
        do {
            let content = try page.html()
            view.loadHTMLString(content, baseURL: nil)
        } catch {
            let message = error.localizedDescription
            DispatchQueue.main.async { self.error = message }
        }
        return view
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
    static func dismantleUIView(_ view: WKWebView, coordinator: Coordinator) {
        view.stopLoading()
        view.navigationDelegate = nil
    }
    final class Coordinator: NSObject, WKNavigationDelegate, WKDownloadDelegate {
        @Binding var share: ShareFile?
        @Binding var error: String?
        private var files: [ObjectIdentifier: URL] = [:]
        init(share: Binding<ShareFile?>, error: Binding<String?>) {
            self._share = share
            self._error = error
        }
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            let url = action.request.url
            if action.shouldPerformDownload && url?.scheme == "blob" {
                decisionHandler(.download)
            } else if url?.absoluteString == "about:blank" {
                decisionHandler(.allow)
            } else {
                decisionHandler(.cancel)
            }
        }
        func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
            download.delegate = self
        }
        func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                      suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
            let ext = (suggestedFilename as NSString).pathExtension.lowercased()
            guard ["html","json"].contains(ext), response.expectedContentLength <= 4_194_304 else {
                self.error = "仅可导出本地游戏或配置。"
                completionHandler(nil)
                return
            }
            let file = FileManager.default.temporaryDirectory
                .appendingPathComponent("zaochang-" + UUID().uuidString + "." + ext)
            files[ObjectIdentifier(download)] = file
            completionHandler(file)
        }
        func downloadDidFinish(_ download: WKDownload) {
            guard let url = files.removeValue(forKey: ObjectIdentifier(download)),
                  let result = try? url.resourceValues(forKeys:[.fileSizeKey]),
                  let size = result.fileSize, size > 0, size <= 4_194_304 else {
                error = "文件未保存，请返回创作页重新导出。"; return
            }
            share = ShareFile(url: url)
        }
        func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
            files.removeValue(forKey: ObjectIdentifier(download))
            self.error = error.localizedDescription
        }
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            error = "网页运行已中断，请返回后重新打开。"
        }
        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError problem: Error) {
            if (problem as NSError).code != NSURLErrorCancelled { error = problem.localizedDescription }
        }
        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError problem: Error) {
            if (problem as NSError).code != NSURLErrorCancelled { error = problem.localizedDescription }
        }
    }
}

struct WebScreen: View {
    let page: LocalPage
    @State private var share: ShareFile?
    @State private var notice: String?
    var body: some View {
        VStack(spacing: 0) {
            if let notice { Text(notice).font(.callout).padding().foregroundStyle(.orange) }
            LocalBrowser(page: page, share: $share, error: $notice)
        }.navigationTitle(page.title)
         .navigationBarTitleDisplayMode(.inline)
         .sheet(item: $share) { ShareSheet(file: $0) }
    }
}
