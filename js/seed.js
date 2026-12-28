// Starter menu and default settings. Edit freely; the owner can also change everything in the dashboard.
export const PLACES = [
  { id: 0, en: 'Drinks', ar: 'مشروبات', desc: 'Coffee, tea, juices and more, hot or iced', descAr: 'قهوة وشاي وعصائر وأكثر، ساخنة أو مثلجة', icon: '☕' },
  { id: 1, en: 'Food', ar: 'طعام', desc: 'Made fresh in our kitchen', descAr: 'محضّر طازجًا في مطبخنا', icon: '🍕' },
  { id: 2, en: 'Desserts', ar: 'حلويات', desc: 'Something sweet', descAr: 'شيء حلو', icon: '🍰' }
];
// [place, category, categoryAr, prep minutes, icon, description, descriptionAr, [[name, nameAr, price], ...]]
const C = [
 [0,'Hot coffee','قهوة ساخنة',5,'☕','A classic hot coffee','قهوة ساخنة كلاسيكية',[['Espresso','إسبريسو',55],['Double espresso','دبل إسبريسو',70],['Americano','أمريكانو',70],['Macchiato','ماكياتو',70],['Cortado','كورتادو',80],['Flat white','فلات وايت',90],['Cappuccino','كابتشينو',85],['Café latte','كافيه لاتيه',90],['Spanish latte','سبانش لاتيه',105],['Caramel macchiato','كراميل ماكياتو',110],['Mocha','موكا',105],['Turkish coffee','قهوة تركي',50],['French coffee','قهوة فرنسية',70],['Ristretto','ريستريتو',55],['Café au lait','كافيه أو ليه',80],['Hazelnut coffee','قهوة بندق',95],['Vanilla coffee','قهوة فانيليا',95]]],
 [0,'Iced coffee','قهوة مثلجة',7,'🧋','Chilled coffee, made to order','قهوة باردة تُحضّر عند الطلب',[['Iced americano','أمريكانو مثلج',80],['Iced latte','لاتيه مثلج',95],['Iced Spanish latte','سبانش لاتيه مثلج',110],['Iced mocha','موكا مثلجة',110],['Iced caramel macchiato','كراميل ماكياتو مثلج',115],['Cold brew','كولد برو',100],['Caramel frappe','فرابيه كراميل',125],['Mocha frappe','فرابيه موكا',125],['Affogato','أفوغاتو',100],['Iced flat white','فلات وايت مثلج',100],['Iced cappuccino','كابتشينو مثلج',95],['Iced hazelnut latte','لاتيه بندق مثلج',110],['Iced vanilla latte','لاتيه فانيليا مثلج',105],['Iced cortado','كورتادو مثلج',95]]],
 [0,'Specialty drinks','مشروبات مميزة',6,'🥛','One of our signature drinks','من مشروباتنا المميزة',[['Pistachio latte','لاتيه فستق',130],['Hazelnut latte','لاتيه بندق',110],['Vanilla latte','لاتيه فانيليا',105],['Dirty chai','ديرتي تشاي',115],['Matcha latte','ماتشا لاتيه',120],['Iced matcha','ماتشا مثلجة',130]]],
 [0,'Hot drinks','مشروبات ساخنة',5,'🍵','Warm and comforting','دافئ ومريح',[['Black tea','شاي أسود',40],['Green tea','شاي أخضر',45],['Mint tea','شاي بالنعناع',45],['Hot chocolate','شوكولاتة ساخنة',90],['Sahlab','سحلب',80],['Cinnamon with milk','قرفة بالحليب',65]]],
 [0,'Tea and herbal','شاي وأعشاب',5,'🫖','Soothing and aromatic','مهدئ وعطري',[['Chamomile','بابونج',40],['Hibiscus karkade','كركديه',45],['Ginger lemon','زنجبيل بالليمون',50],['Earl grey','إيرل جراي',45],['Moroccan tea','شاي مغربي',55],['Iced tea peach','شاي مثلج بالخوخ',70]]],
 [0,'Cold drinks','مشروبات باردة',7,'🍹','Cool and refreshing','بارد ومنعش',[['Fresh mango juice','عصير مانجو طازج',85],['Fresh orange juice','عصير برتقال طازج',75],['Lemon mint','ليمون بالنعناع',70],['Watermelon juice','عصير بطيخ',70],['Guava juice','عصير جوافة',75],['Pomegranate juice','عصير رمان',95],['Sugarcane juice','عصير قصب',55],['Kiwi lemonade','ليمونادة كيوي',85],['Soft drink','مشروب غازي',40],['Water','مياه',15]]],
 [0,'Smoothies and shakes','سموذي وميلك شيك',7,'🥤','Thick, cold and blended fresh','سميك وبارد ومخلوط طازجًا',[['Strawberry smoothie','سموذي فراولة',100],['Mango smoothie','سموذي مانجو',100],['Banana smoothie','سموذي موز',95],['Berry smoothie','سموذي توت',105],['Detox green juice','عصير ديتوكس أخضر',95],['Oreo milkshake','ميلك شيك أوريو',120],['Vanilla milkshake','ميلك شيك فانيليا',110],['Chocolate milkshake','ميلك شيك شوكولاتة',115],['Strawberry milkshake','ميلك شيك فراولة',115]]],
 [0,'Mocktails','موكتيل',7,'🍸','Fruity and alcohol-free','بنكهة الفواكه وبدون كحول',[['Classic mojito','موهيتو كلاسيك',85],['Passion fruit mojito','موهيتو باشن فروت',95],['Strawberry mojito','موهيتو فراولة',95],['Blue lagoon','بلو لاجون',95],['Sunrise','صن رايز',90],['Pina colada','بينا كولادا',100],['Virgin mimosa','ميموزا بدون كحول',100]]],
 [1,'Breakfast','إفطار',15,'🍳','A good start to the day','بداية جيدة ليومك',[['Eggs your way','بيض حسب الطلب',120],['Shakshuka','شكشوكة',130],['Foul with tahini','فول بالطحينة',70],['Falafel plate','طبق فلافل',75],['Avocado toast','توست أفوكادو',150],['Pancake stack','ستاك بان كيك',115],['Croissant with cheese','كرواسون بالجبنة',95],['Full English breakfast','فطور إنجليزي كامل',210],['Cheese omelette','أومليت بالجبنة',95],['French toast','فرنش توست',110],['Granola bowl','بول جرانولا',95],['Halloumi and egg sandwich','ساندوتش حلوم وبيض',105]]],
 [1,'Pizza','بيتزا',20,'🍕','Fresh toppings on a thin crust','إضافات طازجة على عجينة رقيقة',[['Margherita','مارجريتا',170],['Pepperoni','بيبروني',220],['Chicken BBQ','دجاج باربكيو',230],['Vegetable','خضروات',180],['Four cheese','أربعة أجبان',230],['Mushroom truffle','مشروم وترافل',240],['Smoked turkey','رومي مدخن',225],['BBQ beef','لحم باربكيو',245],['Buffalo chicken','دجاج بافلو',230]]],
 [1,'Burgers','برجر',20,'🍔','A juicy burger with fries','برجر طري مع البطاطس',[['Classic beef burger','برجر لحم كلاسيك',190],['Cheese mushroom burger','برجر جبنة ومشروم',220],['Crispy chicken burger','برجر دجاج كريسبي',170],['Double smash burger','دبل سماش برجر',240],['BBQ burger','برجر باربكيو',250],['Veggie burger','برجر نباتي',165]]],
 [1,'Pasta','مكرونة',20,'🍝','Pasta tossed in sauce','مكرونة مع الصلصة',[['Chicken alfredo','دجاج ألفريدو',190],['Penne arrabbiata','بيني أرابياتا',140],['Beef bolognese','بولونيز لحم',200],['Pesto penne','بيني بيستو',170],['Seafood linguine','لينجويني مأكولات بحرية',280],['Chicken carbonara','دجاج كاربونارا',190],['Mac and cheese bake','مكرونة بالجبنة بالفرن',150]]],
 [1,'Sandwiches','ساندوتشات',15,'🥪','Made fresh to order','تُحضّر طازجة عند الطلب',[['Chicken club','تشيكن كلوب',160],['Turkey and cheese','رومي وجبنة',140],['Halloumi pesto','حلوم بيستو',135],['Roast beef','روست بيف',175],['Tuna melt','تونة ميلت',135],['Club cheese panini','بانيني جبنة كلوب',140],['Chicken pesto panini','بانيني دجاج بيستو',155]]],
 [1,'Wraps','راب',15,'🌯','Rolled with generous fillings','محشوة بسخاء',[['Chicken shawarma wrap','راب شاورما دجاج',140],['Falafel wrap','راب فلافل',90],['Beef fajita wrap','راب فاهيتا لحم',165],['Zinger wrap','راب زنجر',150]]],
 [1,'Starters','مقبلات',15,'🍟','Great to share','مناسبة للمشاركة',[['French fries','بطاطس مقلية',60],['Cheese fries','بطاطس بالجبنة',85],['Mozzarella sticks','أصابع موزاريلا',110],['Chicken wings','أجنحة دجاج',150],['Onion rings','حلقات البصل',70],['Garlic bread','خبز بالثوم',65],['Hummus with pita','حمص مع الخبز',85],['Nachos','ناتشوز',130],['Calamari','كالاماري',190],['Spring rolls','سبرينج رول',110]]],
 [1,'Salads','سلطات',10,'🥗','Crisp and light','طازجة وخفيفة',[['Caesar salad','سلطة سيزر',140],['Greek salad','سلطة يونانية',130],['Tuna salad','سلطة تونة',150],['Chicken Caesar','سيزر دجاج',155],['Quinoa salad','سلطة كينوا',150],['Caprese salad','سلطة كابريزي',145],['Fattoush','فتوش',95],['Tabbouleh','تبولة',90]]],
 [1,'Soups','شوربة',10,'🍲','Warm and filling','دافئة ومشبعة',[['Lentil soup','شوربة عدس',70],['Cream of mushroom','كريمة المشروم',85],['Tomato basil','طماطم وريحان',75],['Chicken corn soup','شوربة دجاج وذرة',90]]],
 [1,'Grill','مشويات',22,'🍖','Grilled to order','مشوي عند الطلب',[['Grilled chicken plate','طبق دجاج مشوي',230],['Kofta plate','طبق كفتة',240],['Salmon fillet','فيليه سلمون',360],['Beef steak','ستيك لحم',390],['Mixed grill','مشويات مشكلة',420]]],
 [1,'Kids meals','وجبات الأطفال',15,'🍟','A small portion kids enjoy','وجبة صغيرة يحبها الأطفال',[['Chicken nuggets and fries','ناجتس دجاج وبطاطس',120],['Mini cheeseburger','ميني تشيز برجر',110],['Mac and cheese','مكرونة بالجبنة',100]]],
 [2,'Cakes','كيك',3,'🍰','A slice of something sweet','قطعة حلوة',[['Cheesecake','تشيز كيك',130],['Chocolate cake','كيكة شوكولاتة',120],['Red velvet','ريد فيلفت',120],['Tiramisu','تيراميسو',140],['Carrot cake','كيكة الجزر',125],['Lemon tart','تارت ليمون',115],['Oreo cake','كيكة أوريو',125],['Lotus cake','كيكة لوتس',135],['Chocolate mousse','موس شوكولاتة',110],['Panna cotta','بانا كوتا',115]]],
 [2,'Sweet treats','حلويات ساخنة',12,'🧇','Warm, sweet and made to order','دافئة وحلوة وتُحضّر عند الطلب',[['Chocolate fondant','فوندان شوكولاتة',135],['Nutella waffle','وافل نوتيلا',125],['Lotus crêpe','كريب لوتس',130],['Pancakes','بان كيك',115],['Om Ali','أم علي',95]]],
 [2,'Ice cream','آيس كريم',3,'🍨','Cold and creamy','بارد وكريمي',[['Vanilla scoop','كرة فانيليا',35],['Chocolate scoop','كرة شوكولاتة',35],['Pistachio scoop','كرة فستق',45],['Strawberry sorbet','سوربيه فراولة',40],['Ice cream sundae','آيس كريم صنداي',110],['Ice cream, 3 scoops','آيس كريم 3 كرات',90]]],
 [2,'Pastries','معجنات',3,'🥐','Freshly baked','مخبوز طازج',[['Butter croissant','كرواسون بالزبدة',60],['Chocolate croissant','كرواسون شوكولاتة',70],['Cinnamon roll','سينابون',85],['Danish pastry','دانش',75],['Brownie','براوني',80],['Donut','دونات',55]]],
 [2,'Cookies and sweets','كوكيز وحلويات',3,'🍪','A little something sweet','حلوى صغيرة لذيذة',[['Chocolate chip cookie','كوكيز برقائق الشوكولاتة',45],['Oatmeal raisin cookie','كوكيز الشوفان والزبيب',45],['Macarons, box of 4','علبة ماكارون 4 قطع',120],['Baklava plate','طبق بقلاوة',110],['Basbousa','بسبوسة',70],['Kunafa with cream','كنافة بالقشطة',120]]]
];
export function seedMenu() {
  let n = 0;
  return C.flatMap(([place, cat, catAr, min, icon, desc, descAr, items]) =>
    items.map(([name, nameAr, price]) => ({ id: 'm' + String(++n).padStart(3, '0'), place, cat, catAr, name, nameAr, price, min, icon, desc, descAr, sold: false, order: n })));
}
export const DEFAULT_SETTINGS = {
  cafeName: 'QR',
  insta: '',
  payVisa: true, payInsta: true, payCash: true,
  tables: 20, maxOrder: 20,
  paused: false, hoursOn: false, openFrom: '08:00', openTo: '23:00',
  staff: [1, 2, 1], perStaff: 4,
  pointsPer: 30, rewardAt: 100,
  giftMin: 300,
  servicePct: 0, taxPct: 0,
  ownerWa: '', ownerMail: ''
};
