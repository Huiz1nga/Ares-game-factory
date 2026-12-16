// Deterministic Apple project file for an Xcode 15+ internal simulator probe.
import {createHash} from 'node:crypto'
import {mkdir,writeFile,readdir} from 'node:fs/promises'
const base=new URL('./ZaochangPocket.xcodeproj/',import.meta.url)
await mkdir(new URL('xcshareddata/xcschemes/',base),{recursive:true})
const objects=new Map()
const id=s=>createHash('sha256').update(s).digest('hex').toUpperCase().slice(0,24)
const put=(k,isa,properties)=>{const key=id(k); if(objects.has(key))throw Error(k);objects.set(key,{isa,...properties});return key}
const refs=async (subdir,folder)=>{
  const names=(await readdir(new URL(subdir,import.meta.url))).filter(n=>/\.(swift|metal)$/.test(n)).sort()
  const refs=[],files=[]
  for(const file of names){
    const ref=put('file'+file,'PBXFileReference',{lastKnownFileType:file.endsWith('.metal')?'sourcecode.metal':'sourcecode.swift',path:file,sourceTree:'<group>'})
    refs.push(ref)
    files.push(put('build'+file,'PBXBuildFile',{fileRef:ref}))
  }
  put(folder,'PBXGroup',{children:refs,path:folder,sourceTree:'<group>'})
  return files
}
const appFiles=await refs('./Pocket/Source/','Source'),tests=await refs('./PocketTests/','PocketTests')
const media=put('media','PBXFileReference',{lastKnownFileType:'folder',path:'Media',sourceTree:'<group>'})
const mediaBuild=put('copyMedia','PBXBuildFile',{fileRef:media})
const appProduct=put('builtapp','PBXFileReference',{explicitFileType:'wrapper.application',includeInIndex:0,path:'ZaochangPocket.app',sourceTree:'BUILT_PRODUCTS_DIR'})
const testProduct=put('builttests','PBXFileReference',{explicitFileType:'wrapper.cfbundle',includeInIndex:0,path:'PocketTests.xctest',sourceTree:'BUILT_PRODUCTS_DIR'})
const appGroup=put('pocket','PBXGroup',{children:[id('Source'),media],path:'Pocket',sourceTree:'<group>'})
const products=put('products','PBXGroup',{children:[appProduct,testProduct],name:'Products',sourceTree:'<group>'})
const main=put('main','PBXGroup',{children:[appGroup,id('PocketTests'),products],sourceTree:'<group>'})
function phase(name,kind,files){return put(name,kind,{buildActionMask:2147483647,files,runOnlyForDeploymentPostprocessing:0})}
const appPhases=[phase('code','PBXSourcesBuildPhase',appFiles),phase('deps','PBXFrameworksBuildPhase',[]),phase('mediaPhase','PBXResourcesBuildPhase',[mediaBuild])]
const testPhases=[phase('tcode','PBXSourcesBuildPhase',tests),phase('tdeps','PBXFrameworksBuildPhase',[]),phase('tmedia','PBXResourcesBuildPhase',[])]
const shared={CLANG_ENABLE_MODULES:'YES',CLANG_ENABLE_OBJC_ARC:'YES',IPHONEOS_DEPLOYMENT_TARGET:'17.0',SDKROOT:'iphoneos',SWIFT_VERSION:'5.0',SUPPORTED_PLATFORMS:'iphoneos iphonesimulator',TARGETED_DEVICE_FAMILY:'1,2',MTL_FAST_MATH:'YES'}
const app={PRODUCT_NAME:'$(TARGET_NAME)',PRODUCT_BUNDLE_IDENTIFIER:'com.zaochang.internal.pocket',GENERATE_INFOPLIST_FILE:'YES',INFOPLIST_KEY_CFBundleDisplayName:'造场',INFOPLIST_KEY_UILaunchScreen_Generation:'YES',INFOPLIST_KEY_UIApplicationSceneManifest_Generation:'YES',INFOPLIST_KEY_UISupportedInterfaceOrientations:'UIInterfaceOrientationPortrait UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight',INFOPLIST_KEY_UISupportedInterfaceOrientations_iPad:'UIInterfaceOrientationPortrait UIInterfaceOrientationPortraitUpsideDown UIInterfaceOrientationLandscapeLeft UIInterfaceOrientationLandscapeRight',INFOPLIST_KEY_UIRequiresFullScreen:'YES',CURRENT_PROJECT_VERSION:'15',MARKETING_VERSION:'0.1',LD_RUNPATH_SEARCH_PATHS:['$(inherited)','@executable_path/Frameworks']}
const test={PRODUCT_NAME:'$(TARGET_NAME)',PRODUCT_BUNDLE_IDENTIFIER:'com.zaochang.internal.pocket.tests',GENERATE_INFOPLIST_FILE:'YES',BUNDLE_LOADER:'$(TEST_HOST)',TEST_HOST:'$(BUILT_PRODUCTS_DIR)/ZaochangPocket.app/ZaochangPocket',LD_RUNPATH_SEARCH_PATHS:['$(inherited)','@executable_path/Frameworks','@loader_path/Frameworks']}
function configs(subject,settings){
 const list=[]
 for(const name of ['Debug','Release']){
   const extra=subject==='project'?(name==='Debug'?{ENABLE_TESTABILITY:'YES',SWIFT_OPTIMIZATION_LEVEL:'-Onone',SWIFT_ACTIVE_COMPILATION_CONDITIONS:'DEBUG $(inherited)',DEBUG_INFORMATION_FORMAT:'dwarf',MTL_ENABLE_DEBUG_INFO:'INCLUDE_SOURCE'}:{SWIFT_OPTIMIZATION_LEVEL:'-O',SWIFT_COMPILATION_MODE:'wholemodule',DEBUG_INFORMATION_FORMAT:'dwarf-with-dsym',MTL_ENABLE_DEBUG_INFO:'NO'}):{}
   list.push(put(subject+name,'XCBuildConfiguration',{buildSettings:{...settings,...extra},name}))
 }
 return put(subject+'Conf','XCConfigurationList',{buildConfigurations:list,defaultConfigurationIsVisible:0,defaultConfigurationName:'Release'})
}
const appTarget=put('app','PBXNativeTarget',{buildConfigurationList:configs('app',app),buildPhases:appPhases,buildRules:[],dependencies:[],name:'ZaochangPocket',productName:'ZaochangPocket',productReference:appProduct,productType:'com.apple.product-type.application'})
const proxy=put('testProxy','PBXContainerItemProxy',{containerPortal:id('project'),proxyType:1,remoteGlobalIDString:appTarget,remoteInfo:'ZaochangPocket'})
const dep=put('testDependency','PBXTargetDependency',{target:appTarget,targetProxy:proxy})
const testTarget=put('test','PBXNativeTarget',{buildConfigurationList:configs('test',test),buildPhases:testPhases,buildRules:[],dependencies:[dep],name:'PocketTests',productName:'PocketTests',productReference:testProduct,productType:'com.apple.product-type.bundle.unit-test'})
const project=put('project','PBXProject',{attributes:{BuildIndependentTargetsInParallel:'YES',LastSwiftUpdateCheck:1500,TargetAttributes:{[appTarget]:{CreatedOnToolsVersion:'15.0'},[testTarget]:{CreatedOnToolsVersion:'15.0',TestTargetID:appTarget}}},buildConfigurationList:configs('project',shared),compatibilityVersion:'Xcode 14.0',developmentRegion:'zh-Hans',hasScannedForEncodings:0,knownRegions:['zh-Hans','en','Base'],mainGroup:main,productRefGroup:products,projectDirPath:'',projectRoot:'',targets:[appTarget,testTarget]})
const tag=key=>{const o=objects.get(key);return o?' /* '+(o.name??o.path??o.isa)+' */':''}
const writeValue=v=>{
 if(Array.isArray(v))return v.length?'( '+v.map(writeValue).join(', ')+', )':'()'
 if(typeof v==='object'&&v!==null)return '{ '+Object.entries(v).map(([k,x])=>k+' = '+writeValue(x)+';').join(' ')+' }'
 if(typeof v==='number')return String(v)
 if(objects.has(v))return v+tag(v)
 return /^[A-Za-z0-9_./]+$/.test(v)?v:JSON.stringify(v)
}
const lines=['// !$*UTF8*$!','{',' archiveVersion = 1;',' classes = {};',' objectVersion = 56;',' objects = {']
for(const isa of [...new Set([...objects.values()].map(o=>o.isa))].sort()){
 lines.push('/* Begin '+isa+' section */')
 for(const [key,o] of objects)if(o.isa===isa)lines.push('  '+key+tag(key)+' = '+writeValue(o)+';')
 lines.push('/* End '+isa+' section */')
}
lines.push(' };',' rootObject = '+project+tag(project)+';','}')
await writeFile(new URL('project.pbxproj',base),lines.join('\n')+'\n')
const ref=(key,product,name)=>`<BuildableReference BuildableIdentifier="primary" BlueprintIdentifier="${key}" BuildableName="${product}" BlueprintName="${name}" ReferencedContainer="container:ZaochangPocket.xcodeproj"/>`
const appRef=ref(appTarget,'ZaochangPocket.app','ZaochangPocket'),testsRef=ref(testTarget,'PocketTests.xctest','PocketTests')
await writeFile(new URL('xcshareddata/xcschemes/ZaochangPocket.xcscheme',base),`<?xml version="1.0" encoding="UTF-8"?>
<Scheme LastUpgradeVersion="1500" version="1.7">
<BuildAction parallelizeBuildables="YES" buildImplicitDependencies="YES"><BuildActionEntries>
<BuildActionEntry buildForTesting="YES" buildForRunning="YES" buildForProfiling="YES" buildForArchiving="YES" buildForAnalyzing="YES">${appRef}</BuildActionEntry>
<BuildActionEntry buildForTesting="YES" buildForRunning="NO" buildForProfiling="NO" buildForArchiving="NO" buildForAnalyzing="NO">${testsRef}</BuildActionEntry>
</BuildActionEntries></BuildAction>
<TestAction buildConfiguration="Debug" selectedDebuggerIdentifier="Xcode.DebuggerFoundation.Debugger.LLDB" selectedLauncherIdentifier="Xcode.DebuggerFoundation.Launcher.LLDB" shouldUseLaunchSchemeArgsEnv="YES">
<Testables><TestableReference skipped="NO">${testsRef}</TestableReference></Testables>
</TestAction>
<LaunchAction buildConfiguration="Debug" selectedDebuggerIdentifier="Xcode.DebuggerFoundation.Debugger.LLDB" selectedLauncherIdentifier="Xcode.DebuggerFoundation.Launcher.LLDB" launchStyle="0" useCustomWorkingDirectory="NO" ignoresPersistentStateOnLaunch="NO" debugDocumentVersioning="YES" allowLocationSimulation="NO"><BuildableProductRunnable runnableDebuggingMode="0">${appRef}</BuildableProductRunnable></LaunchAction>
<ProfileAction buildConfiguration="Release" shouldUseLaunchSchemeArgsEnv="YES" useCustomWorkingDirectory="NO" debugDocumentVersioning="YES"><BuildableProductRunnable runnableDebuggingMode="0">${appRef}</BuildableProductRunnable></ProfileAction>
<AnalyzeAction buildConfiguration="Debug"/><ArchiveAction buildConfiguration="Release" revealArchiveInOrganizer="YES"/>
</Scheme>
`)
console.log('Shared scheme and two targets. Sources:',appFiles.length,tests.length)
