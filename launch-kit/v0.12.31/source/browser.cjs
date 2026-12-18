const {chromium}=require('../../../build/launch-tools/node_modules/playwright-core');
module.exports=()=>chromium.launch({executablePath:process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe",chromiumSandbox:true,args:["--allow-file-access-from-files","--disable-background-networking"]});
