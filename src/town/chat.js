// The town has a group on the phone. You take pictures of sixty years ago, and the people of today take pictures of you
// doing it: an elephant on the main street does not go unnoticed. Whatever you bring here for the first time is posted.
import { el, fill } from '../ui/dom.js';
import { FOLK } from './folk.js';
import { save, keep } from '../save.js';
import { lang } from '../ui/i18n.js';
import { clamp, lin } from '../gfx/math.js';
import { saveCanvas } from '../album.js';

const far = (a, b, c, d) => Math.hypot(a - c, b - d);
/** somebody close by hasn't finished */
const t_ = (f, v) => far(f.x, f.z, v.S.x, v.S.z) < 10;
/** when it is worth a picture, in seconds after it has come along */
const WHEN = { twin: 3.6, late: 8.6, whole: 8.2, seek: 3.4, elephant: 4.0, goose: 4.4, clown: 3.0, acrobat: 2.35, photoman: 3.4, singer: 3.6, fiddler: 3.6, lamplighter: 3.4, teacher: 2.5, fishman: 5.4, mother: 3.6, brother: 4.4, sonny: 4.4, dog: 2.8, bather: 3.6, thief: 3.0, donkey: 3.4, pila: 2.6 };
/** the most remarkable first */
const FIRST = ['whole', 'late', 'seek', 'twin', 'elephant', 'bather', 'thief', 'elope', 'goose', 'dog', 'donkey', 'strong', 'newmum', 'chess', 'mahja', 'photoman', 'acrobat', 'clown', 'bridge', 'brother', 'girl', 'mother', 'father', 'lamplighter', 'teacher', 'singer', 'fiddler', 'fishman', 'postman', 'sunma', 'sonny', 'zhen', 'ming', 'tot', 'cat', 'portrait', 'drawing', 'dinner', 'ferry', 'boatman'];
const WHO = {
  vendor: ['A烤肠老张', 'Zhang’s Sausages'], streamer: ['小黄直播', 'Huang LIVE'], gauger: ['水位站老陈', 'Chen, Water Board'], hooker: ['岁月静好', 'Gone Fishing'], snapper: ['大山摄影', 'Dashan Photography'], bride: ['小雨', 'Xiaoyu'], groom: ['小雨老公', 'Xiaoyu’s Husband'],
  oldlady: ['平安是福', 'Peace Is a Blessing'], oldman: ['老孙', 'Old Sun'], dancer: ['舞动人生', 'Dance Is Life'], guide: ['导游小赵', 'Zhao the Guide'], tourist: ['在路上', 'On the Road'], scarfa: ['听花开的声音', 'Listening to Flowers'], painter: ['老莫', 'Mo'],
  kid: ['乐乐妈妈', 'Lele’s Mum'], admin: ['群主', 'Admin'], granny: ['外婆', 'Grandma'], cam: ['水库监控3号', 'Reservoir Cam 3'],
};
/** signs nobody should stand behind */
const BOARDS = [[3.05, 53.0], [27.9, -40.3]];
const SAME = { friend: 'scarfa', netkid: 'kid', sitter: 'oldlady' };
/** 0 is whoever has taken the picture */
const ZH = {
  intro: [[0, '那个穿黄衣服的，是谁家的？'], ['granny', '我家的。']],
  twin: [[0, '刚才不是一个吗？'], ['tourist', '我眼镜没花吧'], ['snapper', '重曝。忘了过片就这样'], ['granny', '那台相机，一直这毛病。']],
  strong: [[0, '健身房开到湖里来了？'], ['streamer', '哥，收徒吗'], ['granny', '别让他举车。真举过。']],
  miss: [[0, '楼都没了，她还站在楼上'], ['scarfa', '求裙子同款'], ['granny', '她在等人。']],
  elope: [[0, '这是搬家？'], ['bride', '好甜！！！'], ['groom', '我也能扛'], ['bride', '你上次扛了三步。']],
  skiff: [[0, '这条船早上没有吧'], ['gauger', '没登记。又一条。']],
  bather: [[0, '报告，湖里有人洗澡'], ['admin', '？？？？？'], ['vendor', '大爷，您家墙呢'], ['granny', '把他送回去。快。']],
  donkey: [[0, '这头驴转了二十分钟了'], ['tourist', '我看它转，看了二十分钟了'], ['granny', '豆子还没放呢。']],
  spinner: [[0, '老太太在纺什么？'], ['dancer', '我奶奶也会'], ['oldman', '那是我姑奶奶。']],
  pila: [[0, '谁家孩子在天上跳？'], ['kid', '我家的也开始跳了'], ['kid', '床塌了']],
  pilb: [[0, '还有一个'], ['kid', '求你们别发了']],
  lanternman: [[0, '老手艺人！'], ['snapper', '这个光，绝了'], ['vendor', '大爷，来十个，挂我摊上']],
  calli: [[0, '有人在水上写字'], ['painter', '这一笔，我写不出来。'], ['granny', '要不要给你家门上写一副？我喊他。']],
  chess: [[0, '有人在湖里下棋'], ['hooker', '这步臭'], ['gauger', '黑的要输'], ['hooker', '你懂什么'], ['admin', '别在群里下。']],
  mahja: [[0, '三缺一！！'], ['dancer', '我来！'], ['granny', '你打不过她们。']],
  mahjb: [[0, '这位奶奶一直没出牌'], ['tourist', '动了动了'], ['tourist', '她挠了下头。']],
  mahjc: [[0, '她在笑'], ['granny', '完了。']],
  thief: [[0, '那个背口袋的，鬼鬼祟祟'], ['gauger', '口袋里有东西在叫'], ['oldman', '……我家的鸡！'], ['oldman', '六十年了！！']],
  newmum: [[0, '这儿有个刚当妈的'], ['kid', '大家小点声'], ['admin', '本群今天静音。']],
  dyer: [[0, '湖面上晒了一匹蓝布'], ['scarfa', '等我！我马上到！'], ['granny', '没干呢。蹭一身。']],
  brolly: [[0, '有人在水上画伞'], ['painter', '她比我画得快。'], ['guide', '往年这儿不卖伞啊']],
  stirrer: [[0, '什么味儿？'], ['vendor', '不是我！'], ['granny', '好酱。三年的。']],
  carpenter: [[0, '有人在湖里造船'], ['gauger', '没登记。……造好了再登记。'], ['hooker', '师傅，给我也打一条']],
  noodler: [[0, '拉面！！！'], ['vendor', '抢我生意'], ['kid', '能加个蛋吗']],
  midwife: [[0, '她叫我让开'], ['granny', '那你就让开。']],
  dad: [[0, '有个人在原地转'], ['tourist', '跟那头驴是一起的吗'], ['granny', '轮到你你也转。']],
  late: [[0, '井边那两个孩子，谁认得？'], ['tourist', '好般配'], ['oldlady', '……认得。']],
  seek: [[0, '那个穿黄衣服的，举着相机，在原地转圈'], ['kid', '现在我家孩子也在转'], ['granny', '别管。玩呢。']],
  whole: [[0, '全镇的人，都在这儿了吧？'], ['oldman', '第二排那个，是我爸'], ['snapper', '中间那个是照相的。照相的从来不在照片里'], ['granny', '这回在了。']],
  elephant: [[0, '谁家的大象？'], ['tourist', '多少钱一张票'], ['admin', '@所有人 本群禁止散养大象'], ['granny', '一会儿就走。它怕生。']],
  goose: [[0, '谁！家！的！鹅！'], ['groom', '它追了我两圈'], ['bride', '三圈。我数了'], ['granny', '别看它眼睛。']],
  clown: [[0, '哪家开业？请小丑了'], ['dancer', '他踩点比我们准'], ['kid', '我问他能不能笑一个，他说加钱']],
  acrobat: [[0, '这姑娘翻了三个跟头，鞋没湿'], ['hooker', '我坐了一早上，鞋湿了三回']],
  photoman: [[0, '前头有人照相，一块钱一张'], ['snapper', '……同行？'], ['tourist', '比你便宜'], ['snapper', '人家那是胶片！']],
  girl: [[0, '这谁家孩子，穿得真复古'], ['kid', '裙子有链接吗'], ['granny', '是我。'], ['admin', '外婆，您又发错群了']],
  brother: [[0, '有个小男孩，绕着人跑'], ['kid', '他家大人呢？'], ['granny', '我家的。'], ['granny', '让他跑吧。']],
  mother: [[0, '有位大姐，见人就问冷不冷'], ['streamer', '她把我拉链拉上了'], ['bride', '她还问我吃了没有，我差点哭了'], ['granny', '她问起我没有？']],
  father: [[0, '有位师傅老问几点了'], ['gauger', '我说快两点了。他说坏了，钟还没敲'], ['vendor', '咱这儿不是没钟吗'], ['granny', '有的。']],
  mahout: [[0, '有人替大象传话'], ['streamer', '大象说什么了？'], [0, '说可以拍，别开闪光灯']],
  lamplighter: [[0, '路灯怎么亮了？'], ['gauger', '不可能。那几根杆子六十年没通电了'], [0, '你出来看'], ['oldlady', '……真亮了。']],
  fishman: [[0, '卖鱼的来了，两毛一条！'], ['hooker', '两毛？？那我坐这一早上图什么'], ['vendor', '我问他能不能扫码'], ['vendor', '他问我扫什么']],
  singer: [[0, '有人唱戏'], ['dancer', '我们把音响关了，没好意思开'], ['oldlady', '这一出，我听过。']],
  teacher: [[0, '有位老师说站直了，我就站直了'], ['dancer', '我们全队都站直了'], ['streamer', '我隔着屏幕也站直了']],
  landlady: [[0, '有人管我要昨天的茶钱'], ['tourist', '昨天这儿不是在水底下吗'], [0, '她说水底下也要给']],
  postman: [[0, '有个邮差问我门牌号'], ['vendor', '送快递的吧'], [0, '他说是信'], ['granny', '问问他，有没有我的。']],
  fiddler: [[0, '谁在拉二胡，听得我想回家'], ['oldman', '我正往家走呢。']],
  tot: [[0, '有个小不点，见人就要抱'], ['admin', '问了一圈，没人认得'], ['granny', '那就抱抱。']],
  cat: [[0, '这只猫看不起我'], ['hooker', '它看了一眼我的桶，走了'], ['streamer', '它谁都看不起']],
  dog: [[0, '两条一模一样的狗！'], ['vendor', '我早上只喂了一条啊'], [0, '白袜子都一样'], ['granny', '是一条。']],
  zhen: [[0, '有位姑娘问我，看见阿明没有'], ['oldlady', '……她穿什么裙子？'], [0, '您认识？'], ['oldlady', '那是我。']],
  ming: [[0, '河边有个小伙子，问他等谁，他说路过'], [0, '问了三遍，都说路过'], ['oldlady', '让他别走。']],
  sunma: [[0, '有人喊小二回家吃饭，这边跑过去三个'], ['kid', '我家那个也跑了'], ['oldman', '……我也跑了。']],
  sonny: [[0, '有个孩子说，再玩一会儿'], ['kid', '他们都这么说'], ['oldman', '我说了六十年。']],
  boy1: [[0, '有小朋友卖作业，一分钱一本'], ['kid', '……语文还是数学？'], ['admin', '@乐乐妈妈 注意影响']],
  boy2: [[0, '这孩子站着睡着了'], ['vendor', '羡慕'], ['gauger', '羡慕']],
  herd: [[0, '有人问我，看见他的牛没有'], ['guide', '带了八年团，头一回有人问我牛']],
  auntA: [[0, '卖梨的说，刚从水里……刚从树上摘的'], ['vendor', '同行的事，我不评论']],
  auntB: [[0, '有人摸了摸我的冲锋衣，说不透气'], ['scarfa', '她说得对'], ['tourist', '八百多呢']],
  auntC: [[0, '两毛钱一包糖，还多给了两颗'], ['vendor', '这么做生意，要亏的'], ['granny', '她家的糖最甜。']],
  uncleA: [[0, '有位大爷说在上海见过我'], [0, '我没去过上海'], ['gauger', '他也没去过']],
  uncleB: [[0, '买个橘子，聊了四十分钟'], ['tourist', '说到他二舅没有'], [0, '刚说到'], [0, '橘子还没给我']],
  boatman: [[0, '有位师傅在找水'], ['gauger', '跟他说，四点就有了']],
  carter: [[0, '米铺的车停在路中间'], ['guide', '米铺？哪个米铺？'], [0, '墙上写着呢，还剩半个字']],
  arch: [[0, '牌坊自己站起来了'], ['gauger', '我今天请假']],
  bridge: [[0, '桥修好了'], ['gauger', '哪座桥？'], [0, '塌了的那座'], ['gauger', '我没批过啊']],
  cart: [[0, '路中间一辆板车，谁的？'], ['admin', '再不挪走，贴条了'], ['guide', '上头写着“米”']],
  ladder: [[0, '捡到一把梯子'], ['admin', '谁的？'], [0, '没人认。我先上去看看']],
  ropeladder: [[0, '树上挂着一把梯子，通到上头'], ['gauger', '谁也别上去'], [0, '……有人上去了']],
  rope: [[0, '两栋楼中间拉了根绳子'], ['gauger', '晾衣服的吧'], [0, '有个穿黄衣服的，在上头走'], ['granny', '……谁？']],
  fish: [[0, '地上有条鱼在跳！'], ['hooker', '我的！！！'], [0, '您的桶在那头呢']],
  ferry: [[0, '河里来了条船'], ['hooker', '我说怎么没鱼'], ['gauger', '没登记过']],
  dinner: [[0, '空院子里摆了一桌菜，还冒热气'], ['vendor', '谁请客？'], ['granny', '先别动筷子。人没齐。']],
  scarecrow: [[0, '地里那个人，站了一下午了'], ['hooker', '比我坐得住'], ['painter', '最好的模特。一动不动']],
  portrait: [[0, '破橱窗里有张老照片，六二年的'], ['scarfa', '这雨衣，网上有同款'], [0, '跟刚才那个拍照的，好像'], ['granny', '巧了。']],
  drawing: [[0, '学校黑板上有幅粉笔画，五个人'], ['kid', '第五个是谁？'], ['granny', '你们刚才，不是都看见了吗。']],
  tree: [[0, '有家院子里的梨树开花了，大冬天的'], ['gauger', '我上礼拜量水位，那儿没有树'], [0, '那这是什么'], ['granny', '我种的。']],
  wellmoon: [[0, '井里有个月亮'], ['gauger', '那是倒影'], [0, '现在是白天']],
  end: [['gauger', '四点了，开闸了。都出来了没有？'], ['admin', '都出来了'], ['guide', '少一个穿黄衣服的'], ['granny', '在我这儿。']],
};
const EN = {
  intro: [[0, 'Who’s the one in yellow?'], ['granny', 'Mine.']],
  twin: [[0, 'Wasn’t there only one of those a minute ago?'], ['tourist', 'It’s not my glasses, is it'], ['snapper', 'Double exposure. Forget to wind on and that’s what you get'], ['granny', 'That camera has always done it.']],
  strong: [[0, 'Did somebody open a gym in the lake?'], ['streamer', 'bro do you take students'], ['granny', 'Don’t let him lift the car. He’s done it before.']],
  miss: [[0, 'The house is gone and she’s still upstairs'], ['scarfa', 'where is that dress from'], ['granny', 'She’s waiting for somebody.']],
  elope: [[0, 'Somebody moving house?'], ['bride', 'SO SWEET!!!'], ['groom', 'I could do that'], ['bride', 'Last time you got three steps.']],
  skiff: [[0, 'That boat wasn’t here this morning, was it?'], ['gauger', 'Not registered. Another one.']],
  bather: [[0, 'Reporting a man having a bath in the lake'], ['admin', '?????'], ['vendor', 'Sir, where are your walls?'], ['granny', 'Send him back. Now.']],
  donkey: [[0, 'That donkey has been going round for twenty minutes'], ['tourist', 'I’ve been watching it for twenty minutes'], ['granny', 'Nobody has put the beans in.']],
  spinner: [[0, 'What is the old lady making?'], ['dancer', 'My nan could do that'], ['oldman', 'That’s my great-aunt.']],
  pila: [[0, 'Whose kid is jumping in mid-air?'], ['kid', 'Now mine are jumping too'], ['kid', 'There goes the bed']],
  pilb: [[0, 'There’s another one'], ['kid', 'please stop posting']],
  lanternman: [[0, 'A real craftsman!'], ['snapper', 'that light. unbelievable'], ['vendor', 'Ten of those for my stall please']],
  calli: [[0, 'Somebody is writing on the water'], ['painter', 'I could never do that stroke.'], ['granny', 'Want one for your door? I’ll call him.']],
  chess: [[0, 'Two men playing chess in the lake'], ['hooker', 'bad move'], ['gauger', 'Black’s losing'], ['hooker', 'what do you know'], ['admin', 'Not in the group chat, please.']],
  mahja: [[0, 'They’re one short!!'], ['dancer', 'Me! Me!'], ['granny', 'You won’t beat those three.']],
  mahjb: [[0, 'She hasn’t played a tile yet'], ['tourist', 'she moved she moved'], ['tourist', 'She scratched her head.']],
  mahjc: [[0, 'She’s smiling'], ['granny', 'That’s it, then.']],
  thief: [[0, 'The one with the sack looks shifty'], ['gauger', 'Something in that sack is clucking'], ['oldman', '… That’s OUR HEN'], ['oldman', 'SIXTY YEARS']],
  newmum: [[0, 'There’s somebody here who has just had a baby'], ['kid', 'Quiet, everybody'], ['admin', 'This group is on mute today.']],
  dyer: [[0, 'There’s blue cloth drying over the lake'], ['scarfa', 'WAIT FOR ME I’m on my way'], ['granny', 'It isn’t dry. You’ll be blue for a week.']],
  brolly: [[0, 'Somebody’s painting umbrellas on the water'], ['painter', 'She’s faster than me.'], ['guide', 'there was never an umbrella stall here']],
  stirrer: [[0, 'What’s that smell?'], ['vendor', 'NOT ME'], ['granny', 'Good sauce. Three years old.']],
  carpenter: [[0, 'Somebody’s building a boat in the lake'], ['gauger', 'Not registered. … It can register when it’s finished.'], ['hooker', 'Make me one too?']],
  noodler: [[0, 'NOODLES!!!'], ['vendor', 'that’s my corner'], ['kid', 'can we have an egg on top']],
  midwife: [[0, 'She told me to get out of the way'], ['granny', 'Then get out of the way.']],
  dad: [[0, 'A man is walking in circles'], ['tourist', 'is he with the donkey?'], ['granny', 'You’d do the same.']],
  late: [[0, 'Those two by the well. Does anybody know them?'], ['tourist', 'They look good together'], ['oldlady', '… I do.']],
  seek: [[0, 'The one in yellow is turning round and round on the spot, holding up a camera'], ['kid', 'Now mine is doing it too'], ['granny', 'Leave them be. They’re playing.']],
  whole: [[0, 'Is that everybody? The whole town?'], ['oldman', 'Second row, that’s my father'], ['snapper', 'The one in the middle is the photographer. They’re never in the picture'], ['granny', 'He is now.']],
  elephant: [[0, 'Whose elephant is this?'], ['tourist', 'How much are the tickets'], ['admin', '@everyone No free-range elephants in this town'], ['granny', 'It won’t stay long. It’s shy.']],
  goose: [[0, 'WHOSE. GOOSE. IS. THIS.'], ['groom', 'It chased me round twice'], ['bride', 'Three times. I counted'], ['granny', 'Don’t look it in the eye.']],
  clown: [[0, 'Who hired a clown? Is there an opening?'], ['dancer', 'He keeps time better than we do'], ['kid', 'I asked him to smile. He said that’s extra']],
  acrobat: [[0, 'She did three somersaults and her shoes are dry'], ['hooker', 'I’ve been sitting here all morning and mine are soaked']],
  photoman: [[0, 'Somebody’s taking portraits, one yuan each'], ['snapper', '… a colleague?'], ['tourist', 'Cheaper than you'], ['snapper', 'He shoots FILM!']],
  girl: [[0, 'Whose little girl is this? Love the vintage look'], ['kid', 'Link to the dress?'], ['granny', 'That’s me.'], ['admin', 'Grandma, wrong group again']],
  brother: [[0, 'There’s a boy running rings round people'], ['kid', 'Where are his parents?'], ['granny', 'He’s ours.'], ['granny', 'Let him run.']],
  mother: [[0, 'A lady is asking everybody if they’re cold'], ['streamer', 'She zipped up my jacket'], ['bride', 'She asked if I’d eaten. I nearly cried'], ['granny', 'Did she ask about me?']],
  father: [[0, 'This gentleman keeps asking the time'], ['gauger', 'I said nearly two. He said oh no, the bell'], ['vendor', 'We don’t have a bell'], ['granny', 'We do.']],
  mahout: [[0, 'Somebody is translating for the elephant'], ['streamer', 'What does it say?'], [0, 'Pictures are fine, no flash']],
  lamplighter: [[0, 'Why are the street lamps on?'], ['gauger', 'Impossible. They haven’t had power for sixty years'], [0, 'Come out and look'], ['oldlady', '… They are on.']],
  fishman: [[0, 'Fish! Twenty fen each!'], ['hooker', 'TWENTY FEN? What am I sitting here for'], ['vendor', 'I asked if he takes cards'], ['vendor', 'He said: takes what']],
  singer: [[0, 'Somebody’s singing opera'], ['dancer', 'We switched our speaker off. It felt rude'], ['oldlady', 'I’ve heard this one before.']],
  teacher: [[0, 'A teacher said stand up straight, so I did'], ['dancer', 'Our whole team did'], ['streamer', 'I did, and I was only watching']],
  landlady: [[0, 'She wants money for yesterday’s tea'], ['tourist', 'Wasn’t this under water yesterday?'], [0, 'She says under water counts too']],
  postman: [[0, 'A postman asked me for my door number'], ['vendor', 'Parcel?'], [0, 'He says it’s a letter'], ['granny', 'Ask him if there’s one for me.']],
  fiddler: [[0, 'Who’s playing? It makes me want to go home'], ['oldman', 'I’m on my way there.']],
  tot: [[0, 'There’s a tiny one who wants to be picked up'], ['admin', 'Asked everybody. Nobody knows whose it is'], ['granny', 'Then pick it up.']],
  cat: [[0, 'This cat looks down on me'], ['hooker', 'It looked into my bucket and left'], ['streamer', 'It looks down on everyone']],
  dog: [[0, 'Two dogs, exactly the same!'], ['vendor', 'But I only fed one this morning'], [0, 'Even the white socks'], ['granny', 'It’s one dog.']],
  zhen: [[0, 'A girl asked me if I’d seen Ming'], ['oldlady', '… What is she wearing?'], [0, 'Do you know her?'], ['oldlady', 'That’s me.']],
  ming: [[0, 'A young man by the river. I asked who he’s waiting for. Just passing, he says'], [0, 'Asked him three times. Just passing'], ['oldlady', 'Don’t let him leave.']],
  sunma: [[0, 'Somebody called her boy in for supper and three people started running'], ['kid', 'Mine ran too'], ['oldman', '… So did I.']],
  sonny: [[0, 'This boy says he’ll play just a bit longer'], ['kid', 'They all say that'], ['oldman', 'I’ve been saying it for sixty years.']],
  boy1: [[0, 'A boy is selling homework. One fen a book'], ['kid', '… Maths or reading?'], ['admin', '@Lele’s Mum please']],
  boy2: [[0, 'This boy is asleep standing up'], ['vendor', 'Lucky'], ['gauger', 'Lucky']],
  herd: [[0, 'Somebody asked me if I’d seen his buffalo'], ['guide', 'Eight years of tours. That’s a first']],
  auntA: [[0, 'She says the pears are fresh from the wat… from the tree'], ['vendor', 'I don’t comment on colleagues']],
  auntB: [[0, 'A lady felt my jacket and said it doesn’t breathe'], ['scarfa', 'She’s right'], ['tourist', 'It cost eight hundred']],
  auntC: [[0, 'Twenty fen for a bag of sweets, and two extra'], ['vendor', 'You can’t run a business like that'], ['granny', 'Hers were the sweetest.']],
  uncleA: [[0, 'This gentleman says he saw me in Shanghai'], [0, 'I’ve never been to Shanghai'], ['gauger', 'Neither has he']],
  uncleB: [[0, 'I bought an orange. We’ve been talking for forty minutes'], ['tourist', 'Has he got to his uncle yet?'], [0, 'Just now'], [0, 'I still don’t have the orange']],
  boatman: [[0, 'A man is looking for the water'], ['gauger', 'Tell him it’s back at four']],
  carter: [[0, 'The rice shop’s cart is blocking the road'], ['guide', 'What rice shop?'], [0, 'It’s on the wall. Half a word of it']],
  arch: [[0, 'The arch has stood up by itself'], ['gauger', 'I’m off today']],
  bridge: [[0, 'The bridge is fixed'], ['gauger', 'Which bridge?'], [0, 'The one that fell down'], ['gauger', 'I never signed that']],
  cart: [[0, 'Whose cart is this, in the middle of the road?'], ['admin', 'Move it or it gets a ticket'], ['guide', 'It says RICE on it']],
  ladder: [[0, 'Found a ladder'], ['admin', 'Whose?'], [0, 'Nobody knows. I’ll have a look up there']],
  ropeladder: [[0, 'There’s a rope ladder in the tree, all the way up'], ['gauger', 'Nobody goes up there'], [0, '… Somebody has gone up there']],
  rope: [[0, 'There’s a rope between those two buildings'], ['gauger', 'For the washing'], [0, 'Somebody in yellow is walking on it'], ['granny', '… Who?']],
  fish: [[0, 'There’s a fish jumping about on the ground!'], ['hooker', 'MINE'], [0, 'Your bucket is over there']],
  ferry: [[0, 'There’s a boat on the canal'], ['hooker', 'So that’s why there are no fish'], ['gauger', 'Not registered']],
  dinner: [[0, 'Supper for five in an empty yard, and it’s still hot'], ['vendor', 'Who’s paying?'], ['granny', 'Don’t touch it. We’re not all here yet.']],
  scarecrow: [[0, 'That man has been standing in the field all afternoon'], ['hooker', 'More patience than me'], ['painter', 'Best model I ever had. Never moved']],
  portrait: [[0, 'Old photo in the broken window. It says 1962'], ['scarfa', 'You can get that raincoat online'], [0, 'Looks just like the one with the camera'], ['granny', 'Fancy that.']],
  drawing: [[0, 'Chalk drawing on the school blackboard. Five people'], ['kid', 'Who’s the fifth?'], ['granny', 'You’ve all just seen them.']],
  tree: [[0, 'There’s a pear tree in flower in that yard. In December'], ['gauger', 'I measured there last week. There was no tree'], [0, 'Then what’s this'], ['granny', 'I planted it.']],
  wellmoon: [[0, 'There’s a moon in the well'], ['gauger', 'That’s a reflection'], [0, 'It’s daytime']],
  end: [['gauger', 'Four o’clock, the gates are open. Is everybody out?'], ['admin', 'Everybody’s out'], ['guide', 'One short. The one in yellow'], ['granny', 'Here with me.']],
};
/** what somebody says to your face, once, about something that has been in the group */
const FACE = {
  zh: { groom: ['goose', '那只鹅……走了没有？'], bride: ['goose', '他跑得比鹅还快。'], gauger: ['bridge', '桥的事，你给我写个说明。'], vendor: ['dog', '那两条狗，到底哪条是我喂的？'], hooker: ['fish', '……我的鱼呢？'], snapper: ['photoman', '他那台相机，卖不卖？'], streamer: ['elephant', '家人们问，大象明天还来不来。'], kid: ['elephant', '大象呢？'], guide: ['bridge', '这座桥，我得加进导游词里。'], dancer: ['clown', '他下回什么时候来？'], oldlady: ['zhen', '……她裙子上，是不是有块补丁？'], oldman: ['sunma', '我跑了，你看见没有？跑得还挺快。'], painter: ['scarecrow', '帮我谢谢地里那位。'], tourist: ['girl', '你就是群里那个穿黄衣服的？'], scarfa: ['auntB', '她说得对，我这丝巾也不透气。'], sitter: ['intro', '你外婆在群里，回得可快了。'], friend: ['intro', '哎，群里说的就是你吧。'] },
  en: { groom: ['goose', 'That goose … has it gone?'], bride: ['goose', 'He was faster than the goose.'], gauger: ['bridge', 'About the bridge. I’ll need that in writing.'], vendor: ['dog', 'Those two dogs. Which one did I feed?'], hooker: ['fish', '… Where’s my fish?'], snapper: ['photoman', 'That camera of his. Is it for sale?'], streamer: ['elephant', 'They’re all asking if the elephant’s on tomorrow.'], kid: ['elephant', 'Where’s the elephant?'], guide: ['bridge', 'I’ll have to put that bridge in my notes.'], dancer: ['clown', 'When’s he coming back?'], oldlady: ['zhen', '… Was there a patch on her dress?'], oldman: ['sunma', 'I ran. Did you see? Quite fast, too.'], painter: ['scarecrow', 'Say thank you to that man in the field.'], tourist: ['girl', 'Are you the one in yellow? From the group?'], scarfa: ['auntB', 'She’s right. My scarf doesn’t breathe either.'], sitter: ['intro', 'Your grandmother answers very quickly in there.'], friend: ['intro', 'Oh, that’s you in the group, isn’t it?'] },
};
export const FACES = FACE;
const zh = () => lang.id === 'zh', T = () => (zh() ? ZH : EN), named_ = (id) => WHO[id]?.[zh() ? 0 : 1] || '';
export const named = named_;
export const THREADS = { zh: ZH, en: EN }, MEMBERS = WHO;
/** a thread as it is read: [who, text] */
export const talk = (q) => [...(T()[q.id] || []), ...(q.intro ? T().intro : [])].map(([w, t]) => [w || q.by, t]);

export class Chat {
  constructor(v) { this.v = v; this.queue = []; this.now = null; this.wait = 0; }
  get log() { return (save.village.chat ||= []); }
  has(id) { return this.log.some((q) => q.id === id) || this.queue.some((q) => q.id === id) || this.next === id; }

  /** has anybody here read about it? Then they say so, once */
  mention(id) { const q = FACE[zh() ? 'zh' : 'en'][id], told = (save.village.faced ||= {}); if (!q || told[id] || !(q[0] === 'intro' ? this.log.length > 2 : this.log.some((o) => o.id === q[0])) || this.now) return null; told[id] = 1; return q[1]; }
  /** something from sixty years ago is standing about. Somebody is bound to notice */
  saw(list, as = null) {
    const v = this.v, rank = (h) => { const i = FIRST.indexOf(h.id); return i < 0 ? 99 : i; }, two = list.find((h, i) => list.findIndex((q) => q.id === h.id) < i), like = (id, h) => h && { ...h, id, of: h }, l = [as && like(as, list.find((h) => h.id === ({ late: 'zhen', whole: 'photoman', seek: 'girl' })[as])), like('twin', two), ...list].filter((h) => h && ZH[h.id] && !this.has(h.id)).sort((a, b) => rank(a) - rank(b)), h = l[0], o = h?.of || h; if (!h || v.fin.on || this.next) return;
    this.next = h.id; v.later(WHEN[h.id] || 2.6, () => { this.next = null; if (!v.S || v.fin.on || !(v.S.held.includes(o) || v.S.kept.includes(o)) || this.has(h.id)) return; h.life = o.life; const q = this.snap(h); if (q) this.queue.push(q); });
  }
  /** not everything worth a picture comes out of a photograph */
  spot(id, x, y, z, w, high) { if (this.has(id) || this.v.fin.on) return; const q = this.snap({ id, p: { x, y, z }, m: { w, h: high } }); if (q) this.queue.push(q); }
  /** from where somebody else is standing: the thing, and you with your camera */
  snap(h) {
    const v = this.v, S = v.S, x = h.life?.x ?? h.p.x, z = h.life?.z ?? h.p.z, y = h.life?.y ?? h.p.y, high = Math.min(h.id === 'tree' ? 4.4 : 3, h.m.h || 1), D = far(x, z, S.x, S.z); if (D > 17) return null;
    const M = [(x + S.x) / 2, (y + S.y) / 2, (z + S.z) / 2], side = Math.atan2(S.x - x, S.z - z), R0 = clamp(D * 0.62 + 1.7 + high * 0.55, 3.3, 9), busy = new Set(ZH[h.id].map(([w]) => w)), key = (f) => SAME[f.id] || (WHO[f.id] ? f.id : /^dance/.test(f.id) ? 'dancer' : 'tourist'), who = v.folk.list.filter((f) => !f.gone && !busy.has(key(f)) && far(f.x, f.z, M[0], M[2]) < 26).sort((a, b) => far(a.x, a.z, M[0], M[2]) - far(b.x, b.z, M[0], M[2]))[0]; let best = null;
    const others = [...S.held, ...S.kept].filter((q) => q !== h && q !== h.of).map((q) => q.life || q.p).concat(v.folk.list.filter((q) => !q.gone).map((q) => (q.put?.x !== undefined ? q.put : q)), BOARDS.map(([x, z]) => ({ x, z, y: S.y })));
    /** is there a clear view of something this wide? Walls, posts, and other people's heads */
    const see = (e, px, py, pz, w) => { const dx = px - e[0], dz = pz - e[2], l = Math.hypot(dx, dz) || 1; for (const q of [0, w, -w]) if (S.now.blocked(e, [px + dz / l * q, py, pz - dx / l * q], (s) => s.held === (h.of || h).id)) return false; let n = 0; for (const q of others) { const k = ((q.x - e[0]) * dx + (q.z - e[2]) * dz) / l; if (k > 0.2 && k < l - 0.5 && Math.abs((q.x - e[0]) * dz - (q.z - e[2]) * dx) / l < 0.42 + w * 0.5 && Math.abs(q.y - S.y) < 1.6) n++; } return n ? 0.5 / n : 1; };
    for (const [up, R, less] of [[1.5, R0, 0], [1.5, R0 * 1.25, 0.1], [1.5, R0 * 0.8, 0.15], [4.6, R0, 0.8], [6.5, R0 * 1.15, 1]]) for (let i = 0; i < 20; i++) {
      const a = i / 20 * Math.PI * 2, ex = M[0] + Math.sin(a) * R, ez = M[2] + Math.cos(a) * R, f = S.now.floor(ex, ez, M[1] + (up > 2 ? 3 : 0.7)); if (up < 2 && (f < -20 || Math.abs(f - M[1]) > 1.3)) continue; const e = [ex, (up < 2 ? f : M[1]) + up, ez]; if (up < 2 && S.now.room && !S.now.room(ex, ez, f + 0.1)) continue; const v1 = see(e, x, y + high * 0.6, z, (h.m.w || 0.35) * 0.9), v2 = v1 && see(e, S.x, S.y + 1.2, S.z, 0.3); if (!v2) continue;
      const s = Math.abs(Math.sin(a - side)) - less + v1 + v2 * 0.7 - (others.some((q) => far(q.x, q.z, ex, ez) < 1.3) ? 0.8 : 0) + (who ? 0.2 * Math.cos(a - Math.atan2(who.x - M[0], who.z - M[2])) : 0) + 0.15 * Math.cos(a - (h.p.yaw || 0)); if (!best || s > best.s) best = { s, e, up, R };
    }
    if (!best) return null; const { e, up } = best, cam = up > 2 || !who, a1 = Math.atan2(x - e[0], e[2] - z), a2 = Math.atan2(S.x - e[0], e[2] - S.z), d = ((a2 - a1 + 9.4248) % 6.2832) - 3.1416, yaw = a1 + d / 2, dist = far(e[0], e[2], M[0], M[2]), top = Math.max(y + high * (h.id === 'elephant' ? 1.15 : 1), S.y + 1.8), low = Math.min(y, S.y), mid = Math.atan2((top + low) / 2 - e[1], dist), tall = Math.atan2(top - e[1], dist) - Math.atan2(low - e[1], dist);
    const wide = clamp(Math.max(Math.abs(d) + 0.30 + (h.m.w || 0.4) * 2.2 / dist, tall * 1.22), 0.42, 1.5), n = 480, c = v.V.picture({ eye: e, yaw, pitch: mid, roll: cam ? 0 : 0.035 * Math.sin(this.log.length * 2.3 + 1), hfov: wide, bob: 0 }, v.now({ me: h.id === 'photoman' ? 'me' : 'mecam', facing: [x, 0, z], from: { x: e[0], y: e[1] - 1.4, z: e[2] } }), null, null, n, n, { vignette: 0.10, grain: 0.02 }), k = document.createElement('canvas'); k.width = k.height = n; const g = k.getContext('2d'); g.drawImage(c, 0, 0);
    const by = cam ? 'cam' : key(who), min = 607 + this.log.length * 9 + (this.log.length * 7) % 5; if (cam) { g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,.62)'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(0,0,0,.10)'; for (let i = 0; i < n; i += 3) g.fillRect(0, i, n, 1); g.font = '700 17px monospace'; g.fillStyle = '#fff'; g.fillText(`CAM 03   ${clockText(min)}:${10 + (min * 7) % 49}`, 14, 28); }
    // whoever it was is seen doing it
    if (!cam && far(who.x, who.z, S.x, S.z) < 24) { const l = far(who.x, who.z, M[0], M[2]) || 1; this.pop = { x: who.x + (M[0] - who.x) / l * 0.5, y: who.y + who.h * 0.74, z: who.z + (M[2] - who.z) / l * 0.5, at: v.t }; v.noise('shutter', who.x, who.z, 0.22, 1.35, 0.3); if (!who.act && !who.path && !who.behind) v.alive.crowd(who, 1.5, (p) => { p.yaw = Math.atan2(M[0] - who.x, M[2] - who.z); }); }
    return { id: h.id, by, pic: k.toDataURL('image/jpeg', 0.74), at: min, ...(this.log.length || this.queue.length ? {} : { intro: 1 }) };
  }
  /** a small flash, over there */
  draw(dots, lift) { const q = this.pop, u = q && (this.v.t - q.at) / 0.32; if (!q || u > 1) return; dots.push({ x: q.x, y: q.y - lift, z: q.z, size: 0.5 + 0.9 * u, color: [1, 1, 1], alpha: 0.9 * (1 - u) }, { x: q.x, y: q.y - lift, z: q.z, size: 0.14, color: [1, 1, 1], alpha: 1 - u }); }
  /** one message after the other in the corner of the screen, once nobody is talking to you */
  /** somebody has something to say to you: that can wait in the notebook. What you haven't had time to read comes back later */
  hush() { const q = this.now; if (!q) return; this.now = null; this.v.hud.ping(null); this.wait = 2.5; if (q.i < 1 && q.t < 2.2) this.queue.unshift(q.q); }
  tick(dt) {
    const v = this.v; if (this.now && v.voiceEnd) this.hush(); if (this.now) {
      const q = this.now; q.t += dt; if (v.S.up) q.t = Math.min(q.t, q.next - 0.4); if (q.t < q.next) return; q.i++; if (q.i >= q.lines.length) { this.now = null; v.hud.ping(null); this.wait = 2.5; return; }
      const [who, text] = q.lines[q.i]; q.next = q.t + 1.5 + text.length * (zh() ? 0.13 : 0.05); v.hud.ping({ q: q.q, group: groupName(), her: who === 'granny', who: named(who), ava: this.face(who), text, first: q.i === 0, n: q.i }); v.g.sound.note?.('mallet', 79 + (q.i % 2) * 5, { gain: 0.10, wet: 0.2 }); return;
    }
    if ((this.wait -= dt) > 0 || !this.queue.length || !v.quiet() || v.S.up || v.reading || v.pose.on || v.alive.list.some((h) => h.life?.line || h.life?.cam) || v.folk.list.some((f) => f.line || f.queue.length && t_(f, v))) return;
    const q = this.queue.shift(), l = talk(q); if (!this.log.includes(q)) { this.log.push(q); save.village.fresh = (save.village.fresh || 0) + 1; v.stash(); v.hud.badge(save.village.fresh); } this.now = { q, lines: q.intro ? [l[0], ...l.slice(-T().intro.length)] : l.slice(0, 2), i: -1, t: 0, next: 0 };      // the rest of it is in the notebook
  }
  /** after the end */
  close() { if (!this.has('end')) { this.log.push({ id: 'end', by: 'gauger', pic: '', at: 960 }); save.village.fresh = (save.village.fresh || 0) + 1; keep(); } }

  face(id) {
    const I = (this.icons ||= {}); if (I[id]) return I[id]; const f = FOLK.find((q) => q.id === id), R = this.v.g.R, [mesh, color] = id === 'granny' ? ['granny', '#3b6fd8'] : id === 'cam' ? ['eye', '#7f8fa8'] : id === 'admin' ? ['teacher', '#8a62b8'] : [f?.mesh || 'tourist', f?.color || '#7fb4d8'];
    try { I[id] = R.icon(mesh, lin(color), { size: 96 }).toDataURL(); } catch { I[id] = ''; } return I[id];
  }
  /** the whole of it, for the notebook */
  page(big) {
    save.village.fresh = 0; keep(); this.v.hud.badge(0); const l = this.log, none = !l.length;
    return el('div.vchat', el('div.vchead', el('b', { text: groupName() }), el('span', { text: `(${128 + (l.some((q) => q.id === 'end') ? 1 : 0)})` })), el('div.vcbody', none ? el('p.vcnone', { text: zh() ? '群里很安静。' : 'It’s very quiet in here.' }) : l.map((q) => this.thread(q, big))));
  }
  thread(q, big) {
    const lines = talk(q); let last = null; const rows = [el('time', { text: clockText(q.at) })];
    if (q.pic) { rows.push(this.row(q.by, el('button.shot', { 'aria-label': lines[0][1], onclick: () => big(q) }, el('img', { src: q.pic, alt: '' })), true)); last = q.by; }
    for (const [who, text] of lines) { rows.push(this.row(who, el('p', { text }), who !== last)); last = who; } return el('div.vthread', rows);
  }
  row(who, body, first) { return el(`div.vmsg${who === 'granny' ? '.her' : ''}${first ? '' : '.on'}`, first ? el('img.ava', { src: this.face(who), alt: '' }) : el('i.ava'), el('div', first ? el('b', { text: named(who) }) : null, body)); }

  /** a picture of the phone, for somebody who isn't in the group */
  async card(q) {
    const W = 1080, P = 44, A = 92, lines = talk(q), c = document.createElement('canvas'), x = c.getContext('2d'), F = (w, s) => `${w} ${s}px Round, "PingFang SC", "Microsoft YaHei", sans-serif`, wrap = (t, w) => { const out = []; let r = ''; for (const k of zh() ? [...t] : t.split(/(?<= )/)) { if (r && x.measureText(r + k).width > w) { out.push(r); r = k; } else r += k; } out.push(r); return out; };
    await document.fonts?.ready; const imgs = {}; for (const [w] of [...lines, [q.by]]) if (!imgs[w]) { const i = new Image(); i.src = this.face(w); await i.decode().catch(() => {}); imgs[w] = i; } const pic = new Image(); if (q.pic) { pic.src = q.pic; await pic.decode(); }
    const lay = (draw) => { let y = 132, last = null; const head = (w) => { if (w === last) return; y += 30; if (draw) { x.save(); x.beginPath(); x.roundRect(P, y, A, A, 22); x.clip(); x.fillStyle = '#d9d3e4'; x.fillRect(P, y, A, A); try { x.drawImage(imgs[w], P - 6, y - 2, A + 12, A + 12); } catch { /* no face */ } x.restore(); x.font = F(700, 27); x.fillStyle = '#877e94'; x.textAlign = 'left'; x.fillText(named(w), P + A + 26, y + 24); } y += 38; last = w; };
      y += 34; if (draw) { x.font = F(700, 25); x.fillStyle = '#a29aae'; x.textAlign = 'center'; x.fillText(clockText(q.at), W / 2, y); }
      if (q.pic) { head(q.by); const s = 640; if (draw) { x.save(); x.beginPath(); x.roundRect(P + A + 26, y, s, s, 26); x.clip(); x.imageSmoothingQuality = 'high'; x.drawImage(pic, P + A + 26, y, s, s); x.restore(); } y += s + 14; }
      for (const [w, t] of lines) { head(w); x.font = F(600, 38); const r = wrap(t, W - P * 2 - A - 26 - 70 - 60), bw = Math.max(...r.map((k) => x.measureText(k).width)) + 60, bh = r.length * 52 + 36; if (draw) { x.fillStyle = w === 'granny' ? '#ffd95e' : '#ffffff'; x.beginPath(); x.roundRect(P + A + 26, y, bw, bh, 26); x.fill(); x.fillStyle = '#1d1826'; x.textAlign = 'left'; r.forEach((k, i) => x.fillText(k.trim(), P + A + 56, y + 57 + i * 52)); } y += bh + 14; } return y; };
    const H = c.height = Math.max(1080, lay(false) + 120); c.width = W; x.fillStyle = '#ebe6f1'; x.fillRect(0, 0, W, H); x.fillStyle = '#f8f6fb'; x.fillRect(0, 0, W, 116); x.fillStyle = '#1d1826'; x.font = F(800, 38); x.textAlign = 'center'; x.fillText(`${groupName()} (128)`, W / 2, 74); x.font = F(800, 46); x.textAlign = 'left'; x.fillText('‹', P, 76); lay(true);
    x.font = F(800, 25); x.fillStyle = '#978ea4'; x.textAlign = 'left'; x.fillText(zh() ? '湖里湖涂' : 'What the Lake Remembers', P, H - 40); x.textAlign = 'right'; x.fillText('michaelypp.github.io/lake-believe', W - P, H - 40); return c;
  }
  async share(q) { return saveCanvas(await this.card(q), `huli-group-${q.id}.jpg`); }
}
export const groupName = () => (zh() ? '湖里镇互助群' : 'Lake Town Neighbours');
const clockText = (m) => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
