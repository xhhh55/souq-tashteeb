// خريطة الموقع: كل مسار وملفه
export const FILE={home:'store',find:'store',depts:'departments',dept:'departments',space:'departments',item:'product',shops:'shops',shop:'shops',studio:'studio',cart:'cart',order:'cart',list:'cart',orders:'orders',done:'orders',account:'login',saved:'login'};
export const fileOf=h=>{const a=h.split('-')[0];return Object.hasOwn(FILE,a)?FILE[a]+'.html'+location.search+'#'+h:null};
