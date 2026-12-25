// مقاس كل قطعة بالسنتيمتر، حتى توگف بحجمها الحقيقي يم غيرها.
// الرقم = الارتفاع. h معلّقة من السقف، w على الحايط، s مادة تنباع بالمتر أو الكيس (ما نعرض ارتفاعها)
const T=`sofa 82 arm 80 coffee 38 dining 90 bed 110 tv 52 wardrobe 214 shelf 60w stool 102 sofa2 95 sofa3 78 arm2 86 lounge 104 pouf 42 coffee2 44 coffee3 36 buffet 78 unit 150 dtable 76 dchair 90 sofa4 92 sofa5 88 arm3 112 rocking 105 console 90 cconsole 82 commode 92 cabinet2 190 ctable 42 side2 56
plant 110 planter 60 palm 210 grass 30s plant2 128 plant3 60 planter2 72
desk 78 ochair 118 desk2 76 shelf2 190 shelf3 180 display 180 meeting 95
cafeset 92 coffeebar 112 espresso 50 booth 108 showcase 125 stool2 75 menub 118 stool3 45
art 100w vase 45 clock 60w cushion 45 dallah 32 mirror2 118w frame 78w vase2 42 vase3 40 screen 188 candle 35 vase4 38 bust 60 horse 38 gclock 205 mclock 32 basket 22
bunk 172 kdesk 92 cot 90 ktoys 90 krug 78s kshelf 128
pergola 260 outset 84 swing 196 grill 112 awning 150w fountain 150 gset 86 picnic 76 pchair 88
fridge 182 washer 86 cooler 105 cooker 90 hood 70w dishwasher 85
gondola 204 rack 164 cashier 112 sign 66w
barber 115 station 204 barber2 128
treadmill 140 bench 112 dumbbell 100 bike 126 rubber 50s
spot 9w pendant 60h wallight 40w gardenlight 60 track 18h lantern 45 globe 96h chand 70h slamp 75w fan 55h lantern2 62h chand2 85h plamp 50 lamp 165 pendant2 90h
cctv 12w smartlock 30w
solarcable 25s inverter 60w solarheat 190 solar 200 battery 90 genset 120
cement 45s sand 40s mesh 60s elastic 40s bitumen 40s foam 60s
ladder 200 toolbox 40 toolch 95
microcement 60s slats 240s
wire 14s conduit 30s switch 9w board 40w
ppr 40s faucet 30 drain 50s faucet_brass 32 tank 150
bathset 110 shower 200 wc 80 vanity 85 mirror 80w shower2 212
heater 75w ac 32w
kitchen 232 top_quartz 40s top_granite 40s kitchen_alu 225
window 120w balcony 215 dblglass 120s netting 120s partition 240
wp_modern 53s rug 100s wp_classic 53s curtain 260
paint_white 32s paint_l 15s primer 34s putty 36s roller 40s paint_color 32s
door 215 door2 216 parq_walnut 90s parq_oak 90s skirting 70s stairs 280 parq_herring 90s parq_smoked 90s
sheet 200s sheet_green 200s ceiling 60s
porc_grey 60s cer_white 60s woodtile 100s glue 60s grout 28s glaze 30s terrazzo 60s brick 40s interlock 40s zellige 36s cotto 45s porc_beige 60s
granite 80s marble_mosul 80s marble_carrara 90s marble_beige 80s stone 50s marble_green 90s`;
const M=Object.fromEntries([...T.matchAll(/([a-z_\d]+) (\d+)([hws]?)(?=\s|$)/g)].map(([,k,h,m])=>[k,{h:+h,m:m==='s'?'f':m||'f',s:m==='s'}]));
const W=Object.fromEntries(`ac 2.65 arm 1.08 arm2 0.80 arm3 0.64 art 0.85 awning 1.91 balcony 0.38 barber 0.85 barber2 0.61 basket 2.16 bathset 1.03 battery 0.57 bed 1.97 bench 1.02 bike 0.94 bitumen 1.68 board 1.00 booth 1.90 brick 1.12 buffet 2.45 bunk 1.19 bust 0.48 cabinet2 0.46 cafeset 1.45 candle 1.11 cashier 1.52 cconsole 1.98 cctv 2.10 ceiling 3.80 cement 1.39 cer_white 0.89 chand 0.75 chand2 0.76 clock 1.00 coffee 2.01 coffee2 1.62 coffee3 2.04 coffeebar 1.77 commode 0.96 conduit 1.40 console 1.37 cooker 0.80 cooler 0.27 cot 1.35 cotto 1.00 ctable 1.53 curtain 0.83 cushion 1.27 dallah 1.22 dblglass 0.52 dchair 0.56 desk 1.62 desk2 1.97 dining 1.90 dishwasher 0.68 display 0.69 door 0.48 door2 0.48 drain 1.49 dtable 1.09 dumbbell 1.28 elastic 1.05 espresso 1.34 fan 2.38 faucet 0.89 faucet_brass 0.86 foam 1.64 fountain 0.68 frame 0.86 fridge 0.54 gardenlight 0.26 gclock 0.34 genset 1.22 glaze 1.36 globe 0.43 glue 0.85 gondola 0.75 granite 0.84 grass 1.62 grill 0.69 grout 1.29 gset 1.58 heater 0.55 hood 1.26 horse 0.63 interlock 1.39 inverter 0.76 kdesk 1.21 kitchen 1.02 kitchen_alu 0.97 krug 2.06 kshelf 0.77 ktoys 1.13 ladder 0.62 lamp 0.29 lantern 0.48 lantern2 0.65 lounge 0.84 marble_beige 0.96 marble_carrara 0.90 marble_green 0.89 marble_mosul 0.82 mclock 1.71 meeting 1.85 menub 0.65 mesh 1.38 microcement 0.99 mirror 0.97 mirror2 0.66 netting 0.66 ochair 0.69 outset 2.55 paint_color 1.06 paint_l 0.73 paint_white 1.15 palm 0.97 parq_herring 0.98 parq_oak 0.91 parq_smoked 1.00 parq_walnut 0.94 partition 0.73 pchair 0.70 pendant 1.00 pendant2 0.58 pergola 1.24 picnic 2.15 plamp 0.50 plant 0.84 plant2 0.43 plant3 0.65 planter 0.86 planter2 1.04 porc_beige 1.00 porc_grey 1.19 pouf 1.26 ppr 1.71 primer 0.93 putty 1.03 rack 0.95 rocking 0.65 roller 0.89 rubber 1.14 rug 1.73 sand 1.17 screen 0.63 sheet 0.84 sheet_green 0.87 shelf 1.60 shelf2 0.55 shelf3 0.94 showcase 1.25 shower 0.63 shower2 0.66 side2 1.01 sign 1.09 skirting 1.42 slamp 0.35 slats 0.94 smartlock 0.72 sofa 2.59 sofa2 1.58 sofa3 1.83 sofa4 1.90 sofa5 1.58 solar 0.76 solarcable 1.65 solarheat 1.09 spot 1.75 stairs 0.83 station 0.76 stone 1.30 stool 0.59 stool2 0.50 stool3 0.99 swing 1.05 switch 1.92 tank 0.77 terrazzo 1.30 toolbox 1.31 toolch 0.98 top_granite 2.00 top_quartz 1.96 track 4.00 treadmill 1.05 tv 3.80 unit 0.62 vanity 1.04 vase 0.52 vase2 0.54 vase3 0.40 vase4 0.65 wallight 0.73 wardrobe 0.79 washer 0.72 wc 0.58 window 0.98 wire 1.54 woodtile 0.68 wp_classic 1.30 wp_modern 1.77 zellige 1.07`.match(/\S+ \S+/g).map(t=>{const[k,v]=t.split(' ');return[k,+v]}));
/* محل يكتب ارتفاع قطعته (x.h) يتقدّم على الجدول */
export const size=x=>{const t=M[x.im];return x.h>0?{h:x.h,m:t?.m||'f',s:false}:t||{h:80,m:'f',s:true}};
export const known=Object.keys(M);
/* على الرف: الكبير يبقى أكبر والصغير يبقى واضح. بالحجم الحقيقي: نفس نسبة السنتيمتر بالضبط */
export const shelf=(h,max)=>Math.max(.36,Math.min(1,(h/max)**.42));
export const ratio=im=>W[im]||1;
