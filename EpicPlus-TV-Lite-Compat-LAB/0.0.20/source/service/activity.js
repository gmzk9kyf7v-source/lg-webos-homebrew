"use strict";
// Cancel the wait, not an already-issued Luna request. A late grant belongs
// exclusively to this fresh activity name and is completed once.
function createCancellable(manager,name,signal,complete){
  return new Promise((resolve,reject)=>{
    let settled=false,granted=false,off=()=>{};
    if(signal)off=signal.onCancel(()=>{if(!settled){settled=true;reject(new Error("Activity preparation cancelled"));}});
    if(settled)return;
    try{
      manager.create(name,activity=>{
        if(granted)return;
        granted=true;
        if(settled){if(activity)complete(activity);return;}
        settled=true;off();resolve(activity);
      });
    }catch(error){if(!settled){settled=true;off();reject(error);}}
  });
}
module.exports={createCancellable};
