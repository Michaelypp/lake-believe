// Everything that is said in the village. asks: her sentence, what she says when you have it, and what she adds when
// you ask her: where it was, and when. folk: the ones who are here today.
import { lang } from '../ui/i18n.js';

const W = {
  zh: {
    name: '湖里镇', enter: '走进湖里镇', again: '接着逛湖里镇', album: '外婆的相册', roll: '马戏团来的那天',
    before: ['外婆的镇子叫湖里。', '六十年前修水库，它真的到湖里去了。', '今年大旱，它又露出来了。', '外婆走不动，把相机塞给我：里头那卷，还没拍完。'],
    hello: '举起来看。从前都在里头。',
    tips: {
      raise: ['点一下鼠标，举起相机', '点快门，举起相机'], shoot: ['再点一下拍下来，右键放下', '再点快门拍下来'], walk: ['WASD 走，鼠标看，按住 Shift 快走', '左手拖着走，右手拖着看'],
      wheel: ['转滚轮：从前会往前走，也会往回倒', '拨动取景框底下的胶片，从前会往前走，也会倒回去'], keep: ['拍进照片的，会到现在来。你再拍一张，它就走', '拍进照片的，会到现在来。你再拍一张，它就走'], give: ['照片送给谁，里头的东西就留在谁那儿', '照片送给谁，里头的东西就留在谁那儿'],
      list: ['按 Tab 翻纸条，按 H 问外婆', '点左上角的纸条翻看，点问号问外婆'], climb: ['对着往前走，就能爬上去', '对着往前走，就能爬上去'], stuck: ['按 H 问问外婆', '点纸条上的问号，问问外婆'],
    },
    partial: '退远一点，拍全了才带得走', deep: '太深了', splash: '扑通。', barred: '从里头闩着', unbar: '门闩开了',
    asks: {
      arch: ['先过牌坊。小时候觉得，它比天还高。', '它站起来了？……照片给我。我拿着，它就倒不了。', '抬头，就在路口。', '它什么时候都在。'],
      bridge: ['过了桥，才算到家。', '桥在呢。走稳点，多少人在这儿掉下去过。', '老街走到底，就是河。', '它什么时候都在。站近点拍。'],
      elephant: ['马戏团来那天，最大的那个最胆小。半条街的人在后头推。', '它是怕水里那头象。', '就卡在桥上，两头都是看热闹的。', '早上九点多，闹了小半个钟头。'],
      fly: ['我哥说他会飞。真飞了，后头除了天什么都没有。', '三秒钟。他逢人就说是一个钟头。', '从茶馆楼上跳的，打着伞。你站低一点，往上拍。', '刚过一点。就那么一下，你手得慢点转。'],
      fish: ['老周的鱼是猫偷的。……行吧，是我端上楼给它的。', '它吃了鱼，我挨了打。它头都没抬。', '茶馆楼上。上不去？点灯的老李有梯子，傍晚他把它靠在茶馆门口。', '鱼是中午吃的。'],
      nose: ['走钢丝那天，全镇的人都仰着头。我爬得最高，往下一看，全是鼻孔。', '老周的最大。', '我爬的是大树。马戏团在树上架了梯子。', '下午三点多，她在上头走，底下没一个低头的。'],
      two: ['大合影里没有我和我哥。那会儿，照相馆里正好没人。', '我们俩就照过这一张。洗出来要一块钱，我们凑了八毛。……他还非说他没眨眼。', '照相馆在老街东边，门上有两扇小窗。', '五点多，全镇人都在戏台前头坐着。'],
      under: ['台上唱的什么，我不知道。台底下的糖是甜的。', '糖是我买的，两毛钱。我哥问哪来的钱，我说捡的。', '戏台底下，从边上钻进去。你得蹲在旁边看。', '晚上九点，正唱着呢。'],
      moons: ['月亮有两个。天上的归我哥，井里的归我。', '他说他那个大。我说我那个近。', '广场东边那口井。', '散戏以前，快十点了。'],
      jar: ['捉迷藏，我哥从天亮找到上学，也没找着我。', '我在缸里睡着了。他当我掉河里了，哭得满街都听见。', '我们家院子里，最大那口缸。墙高，你得站到大象背上，它下午两点在墙根底下歇脚。', '早上，天刚亮。'],
      far: ['我爸天天中午敲钟。他说从上头看，我们家只有指甲盖那么大。', '敲完了，他会朝家里挥挥手。我妈一次也没看见过。', '钟楼。楼下的门早砌死了，走钢丝的姑娘是从树上过去的。', '中午十二点。站到他后头，往家里看。'],
    },
    wish: {
      stream: '直播的小伙子：来点东西吧，什么都行。大点的。', bite: '钓鱼的大叔：哪怕来一条呢。', wed: '拍婚纱的：后头太空了。热闹点，人越多越好。', wait: '井边的老太太：他说他来。我等到开锣，他没来。', show: '小朋友：奶奶说这儿有大戏看。没有啊。', door: '找门的老先生：到了饭点，我妈会站在门口喊我。',
    },
    hint: {
      stream: ['大的？……大象就是从牌坊底下走进来的。', '一大早，不到七点半。'], bite: ['老周的桶，天天搁在摊子边上。', '白天都在。'], wed: ['人都在广场上，他俩后头。', '走钢丝的时候，全镇的人都在。站到桥头来拍。'], wait: ['你问她等到几点。……她走了以后呢？', '九点前后。他是跑着来的。'], show: ['戏台上啊。', '晚上八点半开锣，唱到散场。'], door: ['孙家老二？他妈喊他，半个镇子都听得见。戏台西边那一排。', '六点来钟，天还亮着。'],
    },
    folk: {
      streamer: { near: ['家人们，这就是那个水底下的镇子。', '……对，就这些。还有三个人在看。'], done: '家！人！们！！！', after: ['十万人了。……它吃什么？'], she: '你把它留给人家了？它一天要吃一百斤草。' },
      gauger: { near: ['四点开闸，水就回来了。天黑以前得出来。'], after: ['六十年的水位，都在这根尺子上。', '红椅子上那位是你外婆？她刚才问我，水到她家门口要多久。'] },
      hooker: { near: ['坐了一早上，一个咬钩的都没有。'], done: '……我自己钓的啊。你可看见了。', after: ['嘘。别跟人说。'], she: '老周要是知道，得追到水库那头去。' },
      snapper: { near: ['笑一个。……再笑一个。', '后头太空了，拍出来跟证件照似的。'], done: '好好好，人够了！都看镜头，看镜头！……行吧，看天也行。', after: ['这一组，绝了。'], she: '全镇都喝喜酒去了？' },
      oldlady: { near: ['他说，看戏以前，到井边来一趟。', '我等到开锣。他没来。'], done: '……鞋是湿的。', done2: '他来过。', after: ['傻子。掉河里了，也不说一声。'], she: '让她坐一会儿吧。' },
      kid: { near: ['奶奶说，这儿有大戏看。', '没有啊。'], done: '有！真有！', after: ['嘘。开始了。'], she: '让他坐前头，后头看不见。' },
      oldman: { near: ['我家就在这一排。', '……都长一个样了。哪个门是我的？'], done: '妈。', done2: '我回来晚了。', after: ['她说，菜都热了三回了。'], she: '' },
    },
    open: '行了，过了桥就不用我领着了。剩下的，你自己逛。',
    nudge: { rubble: '路断了？……米铺门口，早上总停着一辆板车。', home: '门推不开？里头闩着呢。那天大象在我们家墙根底下打过盹。', tower: '上不去？走钢丝的姑娘上得去。', tea: '楼上啊……点灯的老李傍晚才来，他有梯子。', gap: '桥断了？你举起来看看。' },
    held: {
      elephant: '你把它带回来干什么？它一天要吃一百斤草。', brother: '……他就在那儿站着？他还是那么高？', brother2: '他才十二。', mother: '妈？……你问问她，饭好了没有。', father: '我爸不爱照相，别让他看见。', girl: '那个扎辫子的，是我。', goose: '离那只鹅远点。', cart: '米铺的车。轮子是歪的，你当心。', ladder: '老李的梯子？他从来不借人。', rope: '你可别上去。……你上去了？', clown: '他下了台，从来不笑。', postman: '你问问他，有没有我们家的信。', teacher: '快，把背挺直了。', lamplighter: '他一来，天就黑了。', ferry: '坐船两分钱。', singer: '她卸了妆，谁都认不出来。', fishman: '问问他，那条鱼还要不要钱。', cat: '你把它放下，它自己会去找椅子。', fiddler: '他看不见，可是谁来了他都知道。', landlady: '赊账免谈。', acrobat: '全镇的男孩子都想娶她。我哥也想。', photoman: '他叫你别动，你就别动。', dog: '它谁家的饭都吃。', mahout: '他跟大象说的话，比跟人说的多。', tot: '这是谁家的孩子？……想不起来了。', ming: '这小子，一天到晚在河边转。', zhen: '她那条裙子，全镇就一条。', sunma: '孙家的。她喊儿子回家，我们也跟着往家跑。', boy1: '功课还没有我好。', uncleB: '一个橘子能跟你说半天。', boy2: '上课老睡觉，后来当了校长。', sonny: '喊三遍才肯回家。', auntA: '她家的梨要泡过水才卖。', auntB: '一匹布能裁出两匹来。', auntC: '两毛钱一包，她给我多抓了两颗。', uncleA: '他说他去过上海。', boatman: '唱得比那个唱戏的好。', carter: '那辆车，他一个人的。',
    },
    names: {
      girl: '我', brother: '我哥', mother: '我妈', father: '我爸', elephant: '大象', mahout: '赶象的', clown: '小丑', acrobat: '走钢丝的', lamplighter: '点灯的老李', fishman: '卖鱼的老周', singer: '唱戏的', teacher: '老师', photoman: '照相的', landlady: '茶馆老板娘', postman: '邮差', goose: '那只鹅', fiddler: '拉胡琴的', boy1: '老师的儿子', boy2: '他同桌', tot: '不知道是谁家的', dog: '大黄', cat: '茶馆的猫', zhen: '阿珍', ming: '阿明', sunma: '孙家妈妈', sonny: '孙家老二', auntA: '卖水果的', auntB: '卖布的', auntC: '摆糖摊的', uncleA: '码头上的', uncleB: '卖橘子的', boatman: '撑船的', carter: '米铺的',
    },
    fin: {
      gone: '（电话里只有水声。）', gone2: '红椅子那位？她从堤上绕过去了，往西。她说她有钥匙。', slip: '外婆不在椅子上了。',
      yard: '这个位子是我的。', ask: '外婆：天擦黑开饭。那天我没吃完，就跑出去看大象了。', hint: ['就在这儿，桌子还在老地方。', '七点半上下，我不在桌边的时候。'],
      talk: ['……都在。', '妈，菜咸了。', '哥。', '那两毛钱，不是捡的。', '我们差两毛，我兜里就有两毛。我没跟你说，买了糖。', '后来水上来了，你说，照片还没取呢。', '……照片不要了。你回来。'],
      water: '水来了。', notyet: '先别拍。', slipGo: '外婆：过桥。', slipBridge: '外婆：要过桥，就得拍它。', keep: '别给我。给了我，我就坐在这儿，哪儿也不去了。', go: '来的那条路淹了，只能走桥。走吧。', bridge: '要过桥，就得拍它。一拍，他们就散了。', press: '……拍吧。', over: '走稳点。', wait: '等一下。',
      pay: '一块钱。八毛是他的，两毛是我的。', give: ['点一下，把照片给她', '点一下，把照片给她'], look: '……', last: '我就说他眨眼了。', lights: (n) => (n > 1 ? `湖里有 ${n} 盏灯。` : '湖里有一盏灯。'), lights2: '你给出去的照片，都还亮着。', by: '湖里湖涂', maker: '做游戏的人　Michaelyp', back: '回到那天', share: '存下这片湖',
    },
    time: (h, m) => `${h < 6 ? '凌晨' : h < 9 ? '清早' : h < 11.5 ? '上午' : h < 13 ? '中午' : h < 17 ? '下午' : h < 19 ? '傍晚' : '晚上'} ${h > 12 ? h - 12 : h}:${String(m).padStart(2, '0')}`,
    done: (n, all) => `${n} / ${all}`, book: '本子', resume: '接着逛', restart: '从头再来', settings: '设置', quit: '回标题', close: '合上', sure: '会清掉这一卷的照片。再点一次就清。', loading: '水正在退',
    tabs: { said: '外婆说的', folk: '别人托我的', map: '外婆画的地图', all: '镇上的人' }, people: (n, all) => `认识了 ${n} 个，还有 ${all - n} 个`, unknown: '还没碰上', here: '你在这儿', askHer: '问外婆', steps: (n) => `${n} 步`,
    places: { arch: '牌坊', street: '老街', rice: '米铺', tea: '茶馆', photo: '照相馆', bridge: '桥', well: '井', tree: '大树', stage: '戏台', tower: '钟楼', school: '学校', home: '我们家', canal: '河', hill: '我坐在这儿' },
  },
  en: {
    name: 'Huli', enter: 'Walk into the village', again: 'Back to the village', album: 'Grandma’s album', roll: 'The day the circus came',
    before: ['Grandma comes from a village called Huli. The name means “in the lake”.', 'Sixty years ago they built a dam, and that is where it went.', 'This winter there was no rain, and it came back out.', 'She can’t walk that far, so she gave me her camera. “There’s a roll in it I never finished.”'],
    hello: 'Hold it up and look. It’s all still in there.',
    tips: {
      raise: ['Click to hold up the camera', 'Tap the shutter to hold up the camera'], shoot: ['Click again to take the picture, right click to put it down', 'Tap the shutter again to take the picture'], walk: ['WASD to walk, mouse to look, Shift to go faster', 'Drag on the left to walk, on the right to look'],
      wheel: ['Turn the wheel: the past runs on, or back', 'Slide the film under the picture: the past runs on, or back'], keep: ['What’s in the photograph comes into today. Take another one and it’s gone', 'What’s in the photograph comes into today. Take another one and it’s gone'], give: ['Give a photograph away, and what’s in it stays with them', 'Give a photograph away, and what’s in it stays with them'],
      list: ['Tab turns the notes, H asks Grandma', 'Tap the note to turn it, the question mark to ask Grandma'], climb: ['Keep walking against it to climb up', 'Keep walking against it to climb up'], stuck: ['Press H to ask Grandma', 'Tap the question mark to ask Grandma'],
    },
    partial: 'Step back. It has to fit into the picture', deep: 'Too deep', splash: 'Splash.', barred: 'Barred from the inside', unbar: 'The bar slides back',
    asks: {
      arch: ['First you go through the gate. I used to think it was taller than the sky.', 'It’s standing again? … Give me the picture. As long as I hold it, it won’t fall.', 'Look up. It’s where the road begins.', 'It was there all day long.'],
      bridge: ['You’re not home until you’ve crossed the bridge.', 'There it is. Mind your step, half the village fell in from there.', 'All the way down Old Street, at the water.', 'It was there all day long. Go up close.'],
      elephant: ['The day the circus came, the biggest one was the biggest coward. Half the street had to push.', 'It was the elephant in the water he was afraid of.', 'He got stuck on the bridge, with people gaping from both ends.', 'A little past nine in the morning.'],
      fly: ['My brother said he could fly. And he did. There was nothing behind him but sky.', 'Three seconds. He told everyone it was an hour.', 'He jumped from the teahouse balcony with an umbrella. Stay low and look up.', 'Just after one. It’s over in no time, so turn the wheel slowly.'],
      fish: ['The cat stole old Zhou’s fish. … All right. I carried it upstairs for him.', 'He got the fish, I got the spanking. He didn’t even look up.', 'Upstairs at the teahouse. No way up? The lamplighter has a ladder. In the evening he leans it on the teahouse.', 'He had the fish at noon.'],
      nose: ['When she walked the rope, the whole village looked up. I had climbed higher than anybody. I looked down, and it was all nostrils.', 'Old Zhou’s were the biggest.', 'I was up in the big tree. The circus had put a ladder on it.', 'Past three in the afternoon. Nobody down there was looking down.'],
      two: ['My brother and I aren’t in the big picture. There happened to be nobody at the photographer’s.', 'The only one there is of the two of us. It cost one yuan to have it printed. We had eighty fen. … And he swore he hadn’t blinked.', 'The photographer’s is on the east side of Old Street. Two small windows, one door.', 'Past five, when everybody else was sitting in front of the stage.'],
      under: ['What they sang up on the stage, I couldn’t tell you. The sweets were good down below.', 'I had bought them, for twenty fen. He asked where I got the money. Found it, I said.', 'Under the stage. We crawled in from the side, so look in from the side.', 'Nine at night, with the singing going on above.'],
      moons: ['There were two moons. The one in the sky was my brother’s. Mine was in the well.', 'He said his was bigger. I said mine was closer.', 'The well is on the east side of the square.', 'Nearly ten, before the show was over.'],
      jar: ['Hide and seek. My brother looked for me from first light until school. He never found me.', 'I’d fallen asleep in the water jar. He thought I was in the river. The whole street heard him cry.', 'The biggest jar in our yard. The wall is high. Stand on the elephant, he was resting beside it at two in the afternoon.', 'Early. It had only just got light.'],
      far: ['My father rang the bell at noon. From up there, he said, our house was as small as a fingernail.', 'When he was done he always waved home. My mother never once noticed.', 'The bell tower. They bricked up the door long ago, but the girl on the rope got there from the tree.', 'Twelve o’clock. Stand behind him and look towards our house.'],
    },
    wish: {
      stream: 'The boy with the phone: give me something, anything. Something big.', bite: 'The angler: even one would do.', wed: 'The wedding photographer: it’s so empty behind them. The more people the better.', wait: 'The lady at the well: he said he’d come. I waited until the drums began. He didn’t.', show: 'The kid: Granny said there’s a big show here. There isn’t.', door: 'The old man looking for his door: at supper time my mother stood outside and called me.',
    },
    hint: {
      stream: ['Something big? … The elephant came in through the gate.', 'First thing in the morning, before half past seven.'], bite: ['Old Zhou always had a bucket beside his stall.', 'It stood there all day.'], wed: ['Everybody was on the square, right behind those two.', 'When she walked the rope, the whole village was there. Take it from the bridge.'], wait: ['Ask her how long she waited. … And after she’d gone?', 'About nine. He came running.'], show: ['On the stage, where else.', 'It began at half past eight and went on until the end.'], door: ['The Suns’ second boy? When his mother called, half the village heard it. The row west of the stage.', 'About six. It was still light.'],
    },
    folk: {
      streamer: { near: ['So, everyone, this is it. The village under the lake.', '… Yeah. That’s all there is. Three people watching.'], done: 'EVERYONE!!!', after: ['A hundred thousand viewers. … What does it eat?'], she: 'You left him the elephant? It eats a hundredweight of grass a day.' },
      gauger: { near: ['They close the gates at four, and the water comes back. Be out before dark.'], after: ['Sixty years of water, all on this one ruler.', 'The lady on the red chair, is that your grandma? She asked me how long it takes to get to her door.'] },
      hooker: { near: ['Here since five. Not one bite.'], done: '… Caught it myself. You saw that.', after: ['Shh. Not a word.'], she: 'If old Zhou knew, he’d chase him to the dam and back.' },
      snapper: { near: ['Smile. … Smile more.', 'It’s so empty behind you. Looks like a passport photo.'], done: 'Yes! That’s a crowd! Everybody look here. Here! … Fine, look at the sky.', after: ['Best set I’ve ever done.'], she: 'So the whole village went to a wedding.' },
      oldlady: { near: ['Before the show, he said, come to the well.', 'I waited until the drums began. He didn’t come.'], done: '… His shoe is wet.', done2: 'He came.', after: ['Silly boy. Fell into the canal and never said a word.'], she: 'Let her sit for a while.' },
      kid: { near: ['Granny said there’s a big show here.', 'There isn’t.'], done: 'There is! There is!', after: ['Shh. It’s starting.'], she: 'Let him sit in front, or he won’t see a thing.' },
      oldman: { near: ['We lived in this row.', '… They all look the same now. Which door was mine?'], done: 'Mum.', done2: 'I’m late.', after: ['She says supper’s been warmed up three times.'], she: '' },
    },
    open: 'There. You don’t need me to show you around any more. The rest you’ll find by yourself.',
    nudge: { rubble: 'The road’s blocked? … In the mornings there was always a handcart outside the rice shop.', home: 'The gate won’t open? It’s barred from the inside. The elephant had a nap right by our wall that day.', tower: 'No way up? The girl on the rope got there.', tea: 'Upstairs … The lamplighter comes in the evening. He has a ladder.', gap: 'The bridge is broken? Hold up the camera.' },
    held: {
      elephant: 'What did you bring him back for? He eats a hundredweight of grass a day.', brother: '… He’s standing there? Is he still that small?', brother2: 'He was only twelve.', mother: 'Mum? … Ask her if dinner’s ready.', father: 'My father hates having his picture taken. Don’t let him see you.', girl: 'The one with the pigtails, that’s me.', goose: 'Stay away from that goose.', cart: 'That’s the rice shop’s. Careful, one wheel is crooked.', ladder: 'The lamplighter’s ladder? He never lends it to anyone.', rope: 'Don’t you dare go up there. … You did, didn’t you?', clown: 'Off stage he never smiled.', postman: 'Ask him if there’s a letter for us.', teacher: 'Quick, sit up straight.', lamplighter: 'When he came round, it was night.', ferry: 'The ferry is two fen.', singer: 'Without the make-up nobody knew her.', fishman: 'Ask him if he still wants the money for that fish.', cat: 'Put him down. He’ll find himself a chair.', fiddler: 'He can’t see, but he always knew who it was.', landlady: 'No credit.', acrobat: 'Every boy in the village wanted to marry her. So did my brother.', photoman: 'If he says don’t move, don’t move.', dog: 'He had dinner at every house.', mahout: 'He talked more to the elephant than to people.', tot: 'Whose little one is that? … I can’t remember.', ming: 'That boy. Always hanging about by the canal.', zhen: 'There was only one dress like that in the village.', sunma: 'The Suns’ mother. When she called, all of us ran home.', boy1: 'My marks were better.', uncleB: 'He sold a story with each orange.', boy2: 'Slept through every lesson. Became a headmaster.', sonny: 'He had to be called three times.', auntA: 'She soaked her pears before she weighed them.', auntB: 'She could cut two bolts out of one.', auntC: 'Twenty fen a bag. She gave me two extra.', uncleA: 'He said he’d been to Shanghai.', boatman: 'He sang better than the singer.', carter: 'Nobody else was allowed to touch that cart.',
    },
    names: {
      girl: 'me', brother: 'my brother', mother: 'my mother', father: 'my father', elephant: 'the elephant', mahout: 'his friend', clown: 'the clown', acrobat: 'the girl on the rope', lamplighter: 'the lamplighter', fishman: 'old Zhou', singer: 'the singer', teacher: 'our teacher', photoman: 'the photographer', landlady: 'the teahouse lady', postman: 'the postman', goose: 'that goose', fiddler: 'the fiddler', boy1: 'the teacher’s son', boy2: 'his friend', tot: 'nobody knows', dog: 'Biscuit', cat: 'the teahouse cat', zhen: 'Ah Zhen', ming: 'Ah Ming', sunma: 'the Suns’ mother', sonny: 'the Suns’ second boy', auntA: 'the fruit seller', auntB: 'the cloth seller', auntC: 'the sweets lady', uncleA: 'from the wharf', uncleB: 'the orange man', boatman: 'the ferryman', carter: 'from the rice shop',
    },
    fin: {
      gone: '(Only the sound of water on the phone.)', gone2: 'The lady on the red chair? She went round by the dam, over to the west. She said she had a key.', slip: 'Grandma isn’t on her chair.',
      yard: 'This was my place.', ask: 'Grandma: supper at dusk. I never finished mine. I ran out to see the elephant.', hint: ['Right here. The table is where it always was.', 'About half past seven, when I wasn’t at the table.'],
      talk: ['… They’re all here.', 'Mum, it’s too salty.', 'Brother.', 'Those twenty fen, I didn’t find them.', 'We were twenty short, and I had twenty in my pocket. I didn’t tell you. I bought sweets.', 'Then the water came, and you said, we haven’t picked up the photograph.', '… Forget the photograph. Come back.'],
      water: 'The water’s coming.', notyet: 'Not yet.', slipGo: 'Grandma: to the bridge.', slipBridge: 'Grandma: to cross it you have to photograph it.', keep: 'Don’t give it to me. If I had it, I’d sit here and never leave.', go: 'The way I came is under water. It has to be the bridge. Come.', bridge: 'To cross it you have to photograph it. And then they’ll be gone.', press: '… Go on. Take it.', over: 'Mind your step.', wait: 'Wait a moment.',
      pay: 'One yuan. Eighty fen from him, twenty from me.', give: ['Click to give her the photograph', 'Tap to give her the photograph'], look: '…', last: 'I told him he blinked.', lights: (n) => (n > 1 ? `There are ${n} lights in the lake.` : 'There is one light in the lake.'), lights2: 'Every photograph you gave away is still lit.', by: 'What the Lake Remembers', maker: 'A game by Michaelyp', back: 'Back to that day', share: 'Save this lake',
    },
    time: (h, m) => `${h > 12 ? h - 12 : h}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`,
    done: (n, all) => `${n} / ${all}`, book: 'Notebook', resume: 'Keep walking', restart: 'Start over', settings: 'Settings', quit: 'Title', close: 'Close', sure: 'This clears the pictures on this roll. Press again to clear it.', loading: 'The water is going down',
    tabs: { said: 'What Grandma said', folk: 'What the others asked for', map: 'Grandma’s map', all: 'Everybody in Huli' }, people: (n, all) => `You’ve met ${n}, ${all - n} to go`, unknown: 'Not met yet', here: 'you are here', askHer: 'Ask Grandma', steps: (n) => `${n} steps`,
    places: { arch: 'the gate', street: 'Old Street', rice: 'rice shop', tea: 'teahouse', photo: 'photographer', bridge: 'the bridge', well: 'the well', tree: 'the big tree', stage: 'the stage', tower: 'bell tower', school: 'school', home: 'home', canal: 'the canal', hill: 'I’m sitting here' },
  },
};
export const words = () => W[lang.id] || W.en;
