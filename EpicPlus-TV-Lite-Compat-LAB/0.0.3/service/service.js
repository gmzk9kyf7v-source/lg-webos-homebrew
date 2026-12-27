'use strict';
// Experimental adapter for LG's webos-service module. This module is NOT exercised on a TV yet.
const fs=require('fs'),path=require('path'),url=require('url'),Service=require('webos-service');
const helper=require('./owned-debug-client'),makeController=require('./controller').makeController;
const appId='com.local.epicplus.tv.lite.compatservice';
const service=new Service(appId+'.bridge');
const appRoot=path.resolve(__dirname,'../../applications',appId);
// Only the packaged app path and packaged script are used. No caller-supplied path, URL or JS.
const localUrl=url.format({protocol:'file',slashes:true,pathname:path.join(appRoot,'index.html')});
const script=fs.readFileSync(path.join(__dirname,'early-script.js'),'utf8');
const controller=makeController({appId:appId,port:9998,localUrl:localUrl,portal:'https://epictvparaiphone.top/iphone/',script:script,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',attach:helper.prepare,
 createActivity:function(name){return new Promise(function(resolve,reject){try{service.activityManager.create(name,function(activity){resolve(activity);});}catch(e){reject(e);}});},
 completeActivity:function(activity){try{service.activityManager.complete(activity,{},function(){});}catch(e){try{service.activityManager.complete(activity,function(){});}catch(ignored){}}}
});
service.register('prepare',function(message){controller.prepare(message);});
service.register('stop',function(message){controller.stop(message);});
process.on('SIGTERM',function(){controller.shutdown();process.exit(0);});
process.on('SIGINT',function(){controller.shutdown();process.exit(0);});
