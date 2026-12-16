const {chromium}=require('playwright');
const fs = require("fs"); 
const path = require("path");
const url='http://127.0.0.1:47361/lab/tidebreak/play/';
async function main(){
const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true,args:['--disable-background-networking','--disable-sync','--disable-component-update','--no-first-run']});
const page=await browser.newPage({viewport:{width:1280,height:720},locale:'zh-CN'});
page.on("pageerror",e=>console.log('Page error',String(e)));
const capture=async (name,p=page)=>{await p.screenshot({path:name+'.png'}); console.log(name,(await p.locator('body').innerText()).slice(0,1000))};
await page.goto(url); await page.waitForTimeout(700);
const readline=require("node:readline");const cli=readline.createInterface({input:process.stdin,output:process.stdout,terminal:false}); 
const input = async (k)=>page.keyboard.press(k), down=async(k)=>page.keyboard.down(k), up=async(k)=>page.keyboard.up(k), wait=async(ms)=>page.waitForTimeout(ms), snap=async(name)=>capture(name), body=async()=>console.log((await page.locator('body').innerText()).slice(0,800));
const play = async()=>{await page.mouse.click(163,522); await wait(500)};
const start=Date.now();
await snap("01-entry");console.log("Ready");
for await(let ln of cli){try{if(ln==='exit')break; await eval('(async()=>{'+ln+'})()'); console.log('Ready',Date.now()-start)}catch(e){console.log(String(e))}}
cli.close();await browser.close();process.exit(0);
}main().catch(e=>{console.log(e);process.exit(1)})
