// Catalog Kho đồ dùng chung client/server (hai bản phải khớp id/giá/hiệu ứng).
export const INVENTORY_CATEGORIES=[
 {id:"all",label:"Tất cả"},{id:"garden",label:"Khu vườn"},{id:"study",label:"Học tập"},
 {id:"pet",label:"Thú cưng"},{id:"special",label:"Đặc biệt"}];
export const INVENTORY_ITEMS=[
 {id:"basic_fertilizer",name:"Phân bón thường",desc:"Thúc mọi cây đang lớn thêm 15%.",category:"garden",rarity:"common",price:20,icon:"sprout",tone:"#65a30d",effect:{type:"boost",percent:15}},
 {id:"premium_fertilizer",name:"Phân bón cao cấp",desc:"Thúc mọi cây đang lớn thêm 40%.",category:"garden",rarity:"rare",price:55,icon:"sparkle-leaf",tone:"#ca8a04",effect:{type:"boost",percent:40}},
 {id:"miracle_fertilizer",name:"Phân bón thần kỳ",desc:"Mọi cây đang lớn chín ngay.",category:"garden",rarity:"epic",price:150,icon:"miracle",tone:"#9333ea",effect:{type:"boost",percent:100}},
 {id:"golden_can",name:"Bình tưới vàng",desc:"Tưới mát mọi cây, lớn thêm 20%.",category:"garden",rarity:"rare",price:300,icon:"can",tone:"#d97706",effect:{type:"boost",percent:20}},
 {id:"magic_lens",name:"Kính lúp phép thuật",desc:"Soi vườn 24 giờ và thúc cây thêm 5%.",category:"garden",rarity:"rare",price:150,icon:"lens",tone:"#0891b2",effect:{type:"lens",percent:5}},
 {id:"water_pack",name:"Túi giọt nước",desc:"Nhận ngay 10 giọt nước tưới cây.",category:"garden",rarity:"common",price:25,icon:"droplet",tone:"#0284c7",effect:{type:"water",amount:10}},
 {id:"rain_cloud",name:"Mây mưa nhỏ",desc:"Nhận ngay 25 giọt nước tưới cây.",category:"garden",rarity:"rare",price:55,icon:"cloud",tone:"#2563eb",effect:{type:"water",amount:25}},
 {id:"compost_bag",name:"Bao đất dinh dưỡng",desc:"Mọi cây đang lớn thêm 25%.",category:"garden",rarity:"common",price:40,icon:"soil",tone:"#92400e",effect:{type:"boost",percent:25}},
 {id:"sun_lamp",name:"Đèn mặt trời",desc:"Sưởi ấm vườn, mọi cây lớn thêm 10%.",category:"garden",rarity:"common",price:35,icon:"sun",tone:"#ea580c",effect:{type:"boost",percent:10}},
 {id:"bee_friend",name:"Bạn ong chăm chỉ",desc:"Ong thụ phấn, mọi cây lớn thêm 20%.",category:"garden",rarity:"rare",price:70,icon:"bee",tone:"#ca8a04",effect:{type:"boost",percent:20}},
 {id:"garden_shield",name:"Khiên bảo vệ cây",desc:"Bảo vệ 1 cây 24 giờ, không nhổ bỏ nhầm được.",category:"garden",rarity:"rare",price:65,icon:"shield",tone:"#059669",effect:{type:"protect",hours:24}},
 {id:"seed_basket",name:"Giỏ hạt giống",desc:"Nhận 1 hạt hướng dương, 1 hạt hồng, 1 hạt táo.",category:"garden",rarity:"rare",price:60,icon:"basket",tone:"#db2777",effect:{type:"seeds",seeds:{sunflower:1,rose:1,apple:1}}},
 {id:"rainbow_seed",name:"Hạt cầu vồng",desc:"Nhận 1 hạt cây thần kỳ quý hiếm.",category:"special",rarity:"epic",price:220,icon:"rainbow-seed",tone:"#7c3aed",effect:{type:"seeds",seeds:{magic:1}}},
 {id:"xp_tonic",name:"Nước tăng XP",desc:"Nhận ngay 30 XP học tập.",category:"study",rarity:"rare",price:80,icon:"flask",tone:"#0d9488",effect:{type:"xp",amount:30}},
 {id:"focus_star",name:"Sao tập trung",desc:"Nhận ngay 1 sao vào ví.",category:"study",rarity:"epic",price:500,icon:"star",tone:"#f59e0b",effect:{type:"star",amount:1}},
 {id:"streak_shield",name:"Khiên giữ chuỗi",desc:"Kích hoạt 1 khiên: lỡ điểm danh 1 ngày vẫn giữ chuỗi.",category:"study",rarity:"rare",price:90,icon:"shield",tone:"#4f46e5",effect:{type:"streak_shield",amount:1}},
 {id:"spin_ticket",name:"Vé vòng quay",desc:"Kích hoạt thêm 1 lượt quay may mắn.",category:"special",rarity:"rare",price:60,icon:"ticket",tone:"#e11d48",effect:{type:"spin",amount:1}},
 {id:"pet_snack",name:"Hộp bánh thú cưng",desc:"Thêm 2 phần thức ăn dinh dưỡng cho thú cưng.",category:"pet",rarity:"common",price:45,icon:"snack",tone:"#ea580c",effect:{type:"pet_food",amount:2}},
 {id:"pet_toy",name:"Đồ chơi thú cưng",desc:"Thú cưng vui vẻ +15, gắn kết +2.",category:"pet",rarity:"rare",price:75,icon:"toy",tone:"#db2777",effect:{type:"pet_toy",amount:15}},
];
export const inventoryItemById=(id)=>INVENTORY_ITEMS.find(i=>i.id===id)||null;
export const RARITY_LABEL={common:"Thường",rare:"Hiếm",epic:"Sử thi",legendary:"Huyền thoại"};
