export const extent = 180;
export const goods = ['纤维','树脂','浆果','虫壳'];
export const recipes = [
  {name:'荆刺矛', cost:[3,2,0,0], key:'spear'},
  {name:'浆果诱饵', cost:[1,0,3,0], key:'bait'},
  {name:'甲虫鞍', cost:[3,2,0,2], key:'saddle'},
  {name:'树脂药膏', cost:[0,1,2,0], key:'salve'},
  {name:'中继接头', cost:[2,4,0,2], key:'coupler'},
];
export const landmarks = [
  {x:0,z:0,name:'坠落营地'},
  {x:50,z:-28,name:'苔径信标'},
  {x:95,z:-87,name:'断桥水渠'},
  {x:139,z:-144,name:'温室灯塔'},
];
export const objectives = ['调查苔径信标，找到求救信号的来源','制作甲虫鞍，骑着甲虫穿过断桥','调查温室灯塔，取回返程电芯','制作中继接头，把电芯带回坠落营地'];
export function newRun(){
  return {x:0,z:3,health:100,stock:[0,0,0,0],items:{},stage:0,mounted:false,tame:null,heading:Math.PI};
}
export function craft(run, recipe){
  if (run.items[recipe.key] && !['bait','salve'].includes(recipe.key)) return '已经制作';
  if (!recipe.cost.every((need,index)=>need<=run.stock[index])) return '材料不足';
  recipe.cost.forEach((need,index)=>run.stock[index]-=need);
  run.items[recipe.key]=(run.items[recipe.key]||0)+1;
  return '已制作'+recipe.name;
}
export function move(run,x,z){
  x=Math.max(-extent,Math.min(extent,x));
  z=Math.max(-extent,Math.min(extent,z));
  if(z < -84 && z > -94 && (Math.abs(x-95)>5 || !run.mounted)) return false;
  run.x=x; run.z=z; return true;
}
