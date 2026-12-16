import SwiftUI
import UniformTypeIdentifiers

@main
struct PocketApp: App {
    var body: some Scene {
        WindowGroup {
            Home()
                .preferredColorScheme(.dark)
                .tint(.lime)
        }
    }
}

extension Color {
    static let lime = Color(red: 0.82, green: 0.96, blue: 0.55)
    static let deepSea = Color(red: 0.048, green: 0.085, blue: 0.115)
    static let slateBlue = Color(red: 0.107, green: 0.18, blue: 0.22)
}

struct DeckButton: ButtonStyle {
    var prominent = false
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.font(.subheadline.weight(.semibold)).multilineTextAlignment(.center)
            .foregroundStyle(prominent ? Color.deepSea : Color.white)
            .frame(maxWidth: .infinity, minHeight: 48)
            .background(prominent ? Color.lime : Color.slateBlue, in: RoundedRectangle(cornerRadius: 14))
            .opacity(configuration.isPressed ? 0.69 : 1)
    }
}

enum Route: Hashable {
    case edit(Recipe)
    case native(Recipe, Entry)
    case web(LocalPage)
}

struct Home: View {
    @StateObject private var shelf = Shelf()
    @State private var cards: [GameCard] = []
    @State private var selected = 90
    @State private var path: [Route] = []
    @State private var uploading = false
    @State private var message: String?
    @State private var preview = true
    @Environment(\.scenePhase) private var phase
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    private var current: GameCard? { cards.first { $0.id == selected } }
    var body: some View {
        NavigationStack(path: $path) {
            ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    HStack {
                        VStack(alignment:.leading, spacing:4) {
                            Text("造场  /  POCKET").tracking(2).font(.caption.bold()).foregroundStyle(Color.lime)
                            Text("从这局开始").font(.largeTitle.bold()).id("top")
                        }
                        Spacer()
                        Button { uploading = true } label: { Label("导入",systemImage:"square.and.arrow.down") }
                            .buttonStyle(.bordered)
                    }
                    if let card = current { featured(card) }
                    if let message { Text(message).font(.callout).foregroundStyle(.orange) }
                    Divider()
                    Text("造场出品").font(.title3.bold())
                    ForEach(cards) { card in
                        Button {
                            selected = card.id
                            preview = true
                            withAnimation(.easeOut(duration:0.22)) { proxy.scrollTo("top",anchor:.center) }
                        } label: {
                            HStack(spacing:12) {
                                if let url = try? Assets.url("clip-\(card.id).jpg"),
                                   let image = UIImage(contentsOfFile: url.path) {
                                    Image(uiImage:image).resizable().scaledToFill().frame(width:90,height:56)
                                        .clipShape(RoundedRectangle(cornerRadius:9))
                                }
                                VStack(alignment:.leading,spacing:4) {
                                    Text(card.recipe.title).font(.headline)
                                    Text(card.recipe.caption).foregroundStyle(.secondary).font(.subheadline)
                                }
                                Spacer()
                                Image(systemName:card.id == selected ? "checkmark.circle.fill" : "play.circle")
                                    .foregroundStyle(Color.lime).font(.title2)
                            }.foregroundStyle(.white).contentShape(Rectangle())
                        }.buttonStyle(.plain)
                    }
                    if !shelf.items.isEmpty {
                        Divider()
                        Text("我的版本").font(.title3.bold())
                        ForEach(shelf.items) { r in
                            NavigationLink(value: Route.edit(r)) {
                                HStack {
                                    Text(r.title)
                                    Spacer()
                                    Text(r.caption).font(.footnote)
                                    Image(systemName:"chevron.right")
                                }.padding(.vertical,9)
                            }
                        }
                    }
                    Divider()
                    NavigationLink(value: Route.web(.bench)) {
                        Label("原画、高清与 WebGL 实测",systemImage:"chart.xyaxis.line")
                    }.buttonStyle(DeckButton())
                    Text("所有作品与高光来自造场团队。草稿仅保留在本机。")
                        .font(.footnote).foregroundStyle(.secondary)
                }.padding(.horizontal,18).padding(.vertical,16).frame(maxWidth:740)
            }
            .frame(maxWidth:.infinity)
            }
            .background(Color.deepSea)
            .toolbar(.hidden, for:.navigationBar)
            .navigationDestination(for: Route.self) { route in
                switch route {
                case .edit(let recipe): EditScreen(initial:recipe).environmentObject(shelf)
                case .native(let recipe,let entry): PlayScreen(recipe:recipe,entry:entry)
                case .web(let page): WebScreen(page:page)
                }
            }
            .task {
                guard cards.isEmpty else { return }
                do { cards = try Assets.cards(); preview = !reduceMotion }
                catch { message = error.localizedDescription }
            }
            .fileImporter(isPresented: $uploading, allowedContentTypes: [.json]) { result in
                do {
                    let recipe = try Recipe.imported(result.get())
                    message = nil
                    path.append(.edit(recipe))
                } catch { message = error.localizedDescription }
            }
        }
    }
    @ViewBuilder func featured(_ card: GameCard) -> some View {
        VStack(alignment:.leading,spacing:12) {
            Reel(number:card.id,active:preview && path.isEmpty && phase == .active && !uploading)
                .aspectRatio(16.0/9.0,contentMode:.fit)
                .background(Color.slateBlue)
                .clipShape(RoundedRectangle(cornerRadius:18))
                .overlay(alignment:.bottomTrailing) {
                    Button { preview.toggle() } label: {
                        Image(systemName:preview ? "pause.fill" : "play.fill")
                            .foregroundStyle(.white).frame(width:44,height:44)
                            .background(.black.opacity(0.55), in:Circle())
                    }.padding(8).accessibilityLabel(preview ? "暂停高光" : "播放高光")
                }
                .accessibilityLabel(card.recipe.title + "实机高光")
            HStack {
                Text(card.recipe.title).font(.title2.bold())
                Spacer()
                Text(String(format:"#%03d",card.id)).font(.caption.monospacedDigit()).foregroundStyle(Color.lime)
            }
            Text(card.lead).foregroundStyle(.secondary)
            HStack(spacing:9) {
                if card.id == 90 {
                    NavigationLink(value:Route.native(card.recipe,.handoff)) {
                        Text("从回头处接手")
                    }.buttonStyle(DeckButton(prominent:true))
                } else {
                    NavigationLink(value:Route.web(.game(card.recipe))) {
                        Text("从头试玩")
                    }.buttonStyle(DeckButton(prominent:true))
                }
                NavigationLink(value:Route.edit(card.recipe)) {
                    Text("做我的版本")
                }.buttonStyle(DeckButton())
            }
            if card.id == 90 {
                Text("接手使用固定的第 360 步。原生试验版保留规则，使用新画面。")
                    .font(.caption).foregroundStyle(.secondary)
            }
        }
    }
}

struct EditScreen: View {
    let initial: Recipe
    @State private var recipe: Recipe
    @State private var file: ShareFile?
    @State private var notice: String?
    @EnvironmentObject private var shelf: Shelf
    init(initial: Recipe) {
        self.initial = initial
        _recipe = State(initialValue: initial)
    }
    var body: some View {
        ScrollView {
            VStack(alignment:.leading,spacing:19) {
                Text("我的版本").font(.caption.bold()).tracking(2).foregroundStyle(Color.lime)
                Text(recipe.title).font(.largeTitle.bold())
                Text("收到时  " + initial.caption).foregroundStyle(.secondary)
                optionTitle("场景")
                Picker("场景",selection:$recipe.world) {
                    ForEach(Recipe.worlds,id:\.self) { key in Text(Recipe.looks[key] ?? key).tag(key) }
                }.pickerStyle(.segmented)
                optionTitle("操控")
                Picker("操控",selection:$recipe.feel) {
                    ForEach(["flow","snap","weight"],id:\.self) { key in Text(Recipe.moves[key] ?? key).tag(key) }
                }.pickerStyle(.segmented)
                optionTitle("目标")
                Picker("目标",selection:$recipe.target) {
                    ForEach(Recipe.lengths,id:\.self) { value in Text("\(value) " + recipe.unit).tag(value) }
                }.pickerStyle(.segmented)
                Text("新版本  " + recipe.caption).font(.subheadline.bold()).foregroundStyle(Color.lime)
                if recipe.number == 90 {
                    NavigationLink(value:Route.native(recipe,.play)) {
                        Label("原生画面试玩",systemImage:"play.fill")
                    }.buttonStyle(DeckButton(prominent:true))
                }
                NavigationLink(value:Route.web(.game(recipe))) {
                    Text("打开网页版试玩与二创")
                }.buttonStyle(DeckButton(prominent:recipe.number != 90))
                HStack {
                    Button("存到我的版本") { shelf.keep(recipe);notice="已存到本机，返回首页即可看到。" }
                    Button("还原收到的版本") { recipe=initial;notice=nil }
                }.buttonStyle(DeckButton())
                Divider()
                Text("把作品交给朋友").font(.title3.bold())
                Button("导出可离线玩的网页") { send(html:true) }.buttonStyle(DeckButton())
                Button("导出可继续修改的配方") { send(html:false) }.buttonStyle(DeckButton())
                Text("网页版内的进一步编辑只保留在网页中，请在该页导出最新版本。此处始终导出上方三个选择。")
                    .font(.footnote).foregroundStyle(.secondary)
                if let notice { Text(notice).font(.callout).foregroundStyle(Color.lime) }
            }.padding(19).frame(maxWidth:620)
        }
        .frame(maxWidth:.infinity).background(Color.deepSea)
        .navigationTitle("创作").navigationBarTitleDisplayMode(.inline)
        .sheet(item:$file) { ShareSheet(file:$0) }
    }
    func optionTitle(_ text: String) -> some View { Text(text).font(.headline) }
    func send(html: Bool) {
        do {
            let data = html ? Data(try recipe.standalone().utf8) : try recipe.encoded()
            file = try ShareFile.write(data,name:"zaochang-" + recipe.id + (html ? ".html" : ".json"))
            notice = nil
        } catch { notice = error.localizedDescription }
    }
}
