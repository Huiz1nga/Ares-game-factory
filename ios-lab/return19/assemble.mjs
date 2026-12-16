// Build a review-only delta against the frozen four-file Windows handoff.
// Does not write the original project, access the Mac or run a command on it.
import {readFileSync as read, writeFileSync, mkdirSync,existsSync,copyFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolve,join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const here=dirname(fileURLToPath(import.meta.url))
const base=resolve(here,'..'),repo=resolve(base,'..')
const suffix=process.argv[2]||'draft'
assert.match(suffix,/^[a-z\d-]{1,18}$/)
const out=resolve(repo,'.local/p19/ios-'+suffix)
const norm=p=>read(p,'utf8').replaceAll('\r\n','\n')
const hash=v=>createHash('sha256').update(v).digest('hex')
function put(key,str){
  const dest=join(out,key)
  mkdirSync(dirname(dest),{recursive:true})
  if(existsSync(dest))assert.equal(hash(read(dest)),hash(str),'do not replace a prior revision: '+key)
  else writeFileSync(dest,str,{flag:'wx'})
}
const before={
  'Pocket/Source/LocalMedia.swift':'1b2e02137784f86cddc83c18302968159dcd9e01ceaae75f6b030d518c27cd43',
  'Pocket/Source/PocketApp.swift':'ca22086e29b4965d128178ff4b8102369ff3aa2f02091ac9d0947c8b13aba493',
  'Pocket/Source/Recipe.swift':'fef9087fc90e795c76811427cea1429c8963a2f1e4ab70580119c4a84e56196b',
  'PocketTests/PocketTests.swift':'9a0e33ac7bff6dc63a7ce31e38a378af075a3e1e9ef15aca30ee49b774e3e25c'
}
const one=(s,k,v)=>{assert.equal(s.split(k).length,2,k);return s.replace(k,()=>v)}
const fragment=name=>norm(join(here,name+'.swift')).trimEnd()+'\n'
const after={}
for(const [path,sha] of Object.entries(before)){
  const s=norm(join(base,path))
  assert.equal(hash(s),sha,'frozen project has moved, review its changes before generating a delta')
  let v=s
  if(path.endsWith('PocketApp.swift')){
    v=one(v,'    case edit(Recipe)','    case edit(Recipe)\n    case returned(Recipe, Recipe)')
    v=one(v,'                case .web(let page): WebScreen(page:page)',[
      '                case .returned(let original, let edit):',
      '                    EditScreen(initial: original, returned: edit).environmentObject(shelf)',
      '                case .web(let page):',
      '                    switch page {',
      '                    case .bench: WebScreen(page: page)',
      '                    case .game:',
      '                        WebScreen(page: page, closeAfterReturn: false) { start, value in',
      '                            guard !path.isEmpty, path.last == Route.web(.game(start)),',
      '                                  value.isAllowed, value.number == start.number else { return false }',
      '                            path[path.count - 1] = .returned(start, value)',
      '                            return true',
      '                        }',
      '                    }'].join('\n'))
    v=one(v,'init(initial: Recipe) {','init(initial: Recipe, returned: Recipe? = nil) {')
    v=one(v,'_recipe = State(initialValue: initial)','_recipe = State(initialValue: returned ?? initial)')
    v=one(v,'Text("从头试玩")','Text("从头试玩与二创")')
    v=one(v,'NavigationLink(value:Route.web(.game(recipe))) {',
      ['NavigationLink {',
       '                    WebScreen(page: .game(recipe)) { start, value in',
       '                        guard recipe == start, value.isAllowed, value.number == start.number else { return false }',
       '                        recipe = value',
       '                        notice = "已带回这版。可继续改、存到我的版本或导出。" ',
       '                        return true',
       '                    }',
       '                } label: {'].join('\n').replace(/ +\n/g,'\n'))
    v=one(v,'网页版内的进一步编辑只保留在网页中，请在该页导出最新版本。此处始终导出上方三个选择。',
      '在网页点「下载我的版本」，确认带回后，这里会更新场景、操控和目标。更换玩法、改变难度或加进阶请保留网页版。')
  }
  if(path.endsWith('LocalMedia.swift')){
    const lines=s.split('struct WebScreen: View {')
    assert.equal(lines.length,2)
    v=lines[0]+fragment('WebScreen')
    // Only one native chooser per download. Ignore late results from older
    // object URLs, never replace a sheet already being inspected.
    v=one(v,'        private var files: [ObjectIdentifier: URL] = [:]',[
      '        private var files: [ObjectIdentifier: URL] = [:]',
      '        private var urls: [ObjectIdentifier: URL] = [:]',
      '        private var latest: URL?'].join('\n'))
    v=one(v,'                decisionHandler(.download)',[
      '                guard share == nil, let url else { decisionHandler(.cancel); return }',
      '                latest = url',
      '                decisionHandler(.download)'].join('\n'))
    v=one(v,'            download.delegate = self',[
      '            urls[ObjectIdentifier(download)] = navigationAction.request.url',
      '            download.delegate = self'].join('\n'))
    v=one(v,'            let ext = (suggestedFilename as NSString).pathExtension.lowercased()',[
      '            guard let source = urls[ObjectIdentifier(download)], source == latest, share == nil else {',
      '                urls.removeValue(forKey: ObjectIdentifier(download))',
      '                completionHandler(nil)',
      '                return',
      '            }',
      '            let ext = (suggestedFilename as NSString).pathExtension.lowercased()'].join('\n'))
    v=one(v,'                self.error = "仅可导出本地游戏或配置。"',[
      '                urls.removeValue(forKey: ObjectIdentifier(download))',
      '                self.error = "仅可导出本地游戏或配置。"'].join('\n'))
    v=one(v,'            guard let url = files.removeValue(forKey: ObjectIdentifier(download)),',[
      '            let id = ObjectIdentifier(download)',
      '            let item = files.removeValue(forKey: id)',
      '            guard let source = urls.removeValue(forKey: id), source == latest, share == nil else {',
      '                if let item { try? FileManager.default.removeItem(at: item) }',
      '                return',
      '            }',
      '            guard let url = item,'].join('\n'))
    v=one(v,'            files.removeValue(forKey: ObjectIdentifier(download))\n            self.error = error.localizedDescription',[
      '            let id = ObjectIdentifier(download)',
      '            if let item = files.removeValue(forKey: id) { try? FileManager.default.removeItem(at: item) }',
      '            guard let source = urls.removeValue(forKey: id), source == latest, share == nil else { return }',
      '            self.error = error.localizedDescription'].join('\n'))
  }
  if(path.endsWith('Recipe.swift'))v=s.trimEnd()+'\n'+fragment('RecipeReturn')
  if(path.endsWith('PocketTests.swift'))v=s.trimEnd()+'\n'+fragment('ReturnTests')
  assert.notEqual(v,s)
  put('Before/'+path,s)
  put('Review/'+path,v)
  after[path]=hash(v)
}
const diff=spawnSync('git',['-c','core.autocrlf=false','diff','--no-index','--no-color','--src-prefix=a/','--dst-prefix=b/','--','Before','Review'],{cwd:out,encoding:'utf8'})
assert.equal(diff.status,1,diff.stderr)
const patch=diff.stdout.replaceAll('a/Before/','a/').replaceAll('b/Review/','b/').replaceAll('\r\n','\n')
assert.equal(patch.split('\ndiff --git ').length,4)
put('Zaochang-Pocket-Return19.patch',patch)
const probe=spawnSync('git',['apply','--check','--whitespace=error','--directory=.local/p19/ios-'+suffix+'/Before',join(out,'Zaochang-Pocket-Return19.patch')],{cwd:repo,encoding:'utf8'})
assert.equal(probe.status,0,probe.stderr)
put('delta.json',JSON.stringify({scope:'four local handoff files, LF',before,after,patch:hash(patch),appliesToFrozenSource:true,swiftBuilt:false,macAcknowledged:false,onDevice:false},null,2)+'\n')
console.log('checked delta against',Object.keys(after).length,'files',hash(patch))
