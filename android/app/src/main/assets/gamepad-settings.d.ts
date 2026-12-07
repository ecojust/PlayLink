export function readSensitivity(): {move:number; aim:number};
export function sensitivityURL(value:string):string;
export function mountSensitivity(container:HTMLElement, t?:((text:string)=>string), options?:{
  onSave?:()=>void;
  onCancel?:()=>void;
  isActive?:()=>boolean;
}):{destroy():void};
export function openSensitivity(t?:(text:string)=>string):void;
export function sensitivityShortcut(canOpen:()=>boolean, t?:((text:string)=>string), game?:{playing:()=>boolean; exit:()=>void}, onOpen?:()=>void):void;
