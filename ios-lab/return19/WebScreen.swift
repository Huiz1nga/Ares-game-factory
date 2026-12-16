struct WebScreen: View {
    let page: LocalPage
    let returnDraft: ((Recipe, Recipe) -> Bool)?
    let closeAfterReturn: Bool
    init(page: LocalPage, closeAfterReturn: Bool = true, returnDraft: ((Recipe, Recipe) -> Bool)? = nil) {
        self.page = page
        self.closeAfterReturn = closeAfterReturn
        self.returnDraft = returnDraft
    }
    @State private var share: ShareFile?
    @State private var notice: String?
    @State private var pending: Recipe?
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        VStack(spacing: 0) {
            if let notice {
                Text(notice).font(.callout).padding().foregroundStyle(.orange)
            } else if returnDraft != nil {
                Text("改完点「下载我的版本」，可带回创作页。")
                    .font(.footnote).padding(8).foregroundStyle(Color.lime)
            }
            LocalBrowser(page: page, share: $share, error: $notice)
        }.navigationTitle(page.title)
         .navigationBarTitleDisplayMode(.inline)
         .sheet(item: $share, onDismiss: finishReturn) { file in
             if returnDraft != nil, case .game(let start) = page, file.url.pathExtension.lowercased() == "html" {
                 ReturnSheet(file: file, start: start) { value in
                     pending = value
                     share = nil
                 }
             } else {
                 ShareSheet(file: file)
             }
         }
    }

    private func finishReturn() {
        guard let value = pending else { return }
        pending = nil
        guard case .game(let start) = page, let replace = returnDraft, replace(start, value) else {
            notice = "原稿已有改动，未覆盖。请在这里保留网页版。"
            return
        }
        if closeAfterReturn { dismiss() }
    }
}

private struct ReturnSheet: View {
    let file: ShareFile
    let start: Recipe
    let accept: (Recipe) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var choice: Recipe?
    @State private var warning: String?
    @State private var sharing = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Text("造场  /  \(start.title)").font(.subheadline.bold()).foregroundStyle(Color.lime)
                Text("带回创作页？").font(.largeTitle.bold())
                Text("进入前　" + start.caption).foregroundStyle(.secondary)
                if let value = choice {
                    Text("这一次　" + value.caption).font(.headline)
                    if value == start {
                        Text("两边设置已经相同。").font(.callout)
                    } else {
                        Text("只带回场景、操控和目标。不会带回进度、对照目标或附言。确认后可再改，也可还原收到的版本。")
                            .font(.callout).foregroundStyle(.secondary)
                        Button("把这版带回创作页") { accept(value) }
                            .buttonStyle(DeckButton(prominent: true))
                            .accessibilityIdentifier("pocket.useLatest")
                    }
                } else if let warning {
                    Text(warning).foregroundStyle(.orange)
                } else {
                    ProgressView("正在核对本次下载")
                }
                Button("保留完整网页或分享") { sharing = true }
                    .buttonStyle(DeckButton())
                Button("继续试玩，不动原稿") { dismiss() }
                    .buttonStyle(DeckButton())
            }.padding(20).frame(maxWidth: 620)
        }
        .frame(maxWidth: .infinity)
        .background(Color.deepSea)
        .presentationDragIndicator(.visible)
        .task(id: file.id) {
            choice = nil
            warning = nil
            do { choice = try Recipe.latestDownload(file, for: start) }
            catch { warning = error.localizedDescription }
        }
        .sheet(isPresented: $sharing) { ShareSheet(file: file) }
    }
}
