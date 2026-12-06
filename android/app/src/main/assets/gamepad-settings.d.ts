export function readSensitivity(): {move:number; aim:number};
export function sensitivityURL(value:string):string;
export function openSensitivity(t?:(text:string)=>string):void;
export function sensitivityShortcut(canOpen:()=>boolean, t?:((text:string)=>string), game?:{playing:()=>boolean; exit:()=>void}):void;
