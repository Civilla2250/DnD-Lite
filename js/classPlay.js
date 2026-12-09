import {calculateCharacterStats} from './statCalculator.js';

export function playState(character) {
    character.playState ??= {resources:{},currentHp:null,temporaryHp:0,activeFormId:null,companions:{},notes:''};
    character.playState.resources ??= {};
    character.playState.companions ??= {};
    return character.playState;
}
const resourceKey=(character,id)=>`${character.class?.id??'none'}:${id}`;
export function remainingResource(character,resource) {
    if (!Number.isFinite(resource.maximum)) return null;
    const value=character.playState?.resources?.[resourceKey(character,resource.id)];
    return Number.isFinite(value)?Math.max(0,Math.min(resource.maximum,value)):resource.maximum;
}
export function setResource(character,catalogs,id,value) {
    const resource=calculateCharacterStats(character,catalogs).resources.find(r=>r.id===id);
    if(!resource||!Number.isFinite(resource.maximum)||!Number.isFinite(value))return false;
    playState(character).resources[resourceKey(character,id)]=Math.max(0,Math.min(resource.maximum,value));
    return true;
}
export function takeRest(character,catalogs,kind) {
    if(!['short','long'].includes(kind))return;
    for(const resource of calculateCharacterStats(character,catalogs).resources){
        const remaining=remainingResource(character,resource);
        if(remaining===null)continue;
        if(kind==='long'||resource.shortRestRecovery==='all'||resource.recharge==='short_rest')setResource(character,catalogs,resource.id,resource.maximum);
        else if(Number.isFinite(resource.shortRestRecovery))setResource(character,catalogs,resource.id,remaining+resource.shortRestRecovery);
    }
    // HP, duration, concentration and companion recovery need the game master's
    // ruling. A rest button only applies explicitly specified resource recovery.
}
export function grantTemporaryHp(character,value){
    if(Number.isFinite(value))playState(character).temporaryHp=Math.max(character.playState.temporaryHp??0,value,0);
}
export function activateForm(character,catalogs,id){
    if(!id){playState(character).activeFormId=null;return true;}
    const computed=calculateCharacterStats(character,catalogs),form=computed.forms.find(f=>f.id===id);
    if(!form)return false;
    const resource=computed.resources.find(r=>r.id===form.formResource);
    if(!resource||(remainingResource(character,resource)??0)<1)return false;
    setResource(character,catalogs,resource.id,remainingResource(character,resource)-1);
    playState(character).activeFormId=id;
    const ids=new Set(Object.values(character.abilities??{}).flat().map(a=>a.id));
    const temp=form.formStats?.armorClass!=null?Math.max(form.formTemporaryHp??0,...catalogs.abilities.filter(a=>ids.has(a.id)&&a.role!=='form').map(a=>a.formTemporaryHp??0)):form.formTemporaryHp??0;
    grantTemporaryHp(character,temp);
    return true;
}

export function convertSorcery(character,catalogs,level,direction){
    if(character.class?.id!=='sorcerer'||![1,2].includes(level))return false;
    const rr=calculateCharacterStats(character,catalogs).resources;
    const points=rr.find(r=>r.id==='sorcery-points'),slot=rr.find(r=>r.id==='spell-slots-'+level);
    if(!points||!slot)return false;
    const p=remainingResource(character,points),s=remainingResource(character,slot);
    if(direction==='to-points'){
        if(s<1||p+level>points.maximum)return false;
        setResource(character,catalogs,slot.id,s-1);setResource(character,catalogs,points.id,p+level);return true;
    }
    if(direction==='to-slot'){
        const cost=level===1?2:3;
        // Overflow spell slots were explicitly left open in the source report.
        if(p<cost||s>=slot.maximum)return false;
        setResource(character,catalogs,points.id,p-cost);setResource(character,catalogs,slot.id,s+1);return true;
    }
    return false;
}
