// The story's words. asks: [what she says, what she says once you have it, a plain hint]; says: her remarks (core/story.js knows when).
// {a}, {b}, {c} are things; how they are named depends on the language.
import { lang } from './i18n.js';

const zh = {
  start: '开始', goOn: (n, name) => `接着拍　第 ${n} 页　${name}`, look: '翻开相册', pageN: (n) => `第 ${n} 页`, next: '翻到下一页', last: '翻到最后', again: '重拍这一页', savePage: '保存这一页', saveAll: '保存整本相册', album: '外婆的相册',
  albumSub: '十四页，四十张。', lists: '十二张小单子', listsSub: '没有故事，单子上写什么就拍什么。', skip: '先跳过这一张', skipped: '想不起来就算了。', blank: '想不起来了', lost: '看过的照片不会丢，随时可以翻开重拍。',
  flip: '翻到背面', front: '看照片', ink: '外婆的字', note: '点开照片，翻过来看看。', unwritten: '这张背面没有写字。',
  zoomStep: '切换变焦倍率', quickHint: '按 H 或手柄 X 看提示。', tapHint: '点问号看提示，点倍率切换变焦。',
  takeIt: '黄框亮了，按空格或点击拍照', tapIt: '黄框亮了，点红色快门', padIt: '黄框亮了，按 A 拍照',
  findChair: '让红椅子完整地出现在画面里', findCat: '转过头，再回来看一眼', walkDoor: '朝门走过去，就能翻页', alignCat: '往后退，让远处的猫坐上椅子',
  waitPrint: '等照片显影……',
  bearings: { wide: '先拉回到 1×', away: '先转身，听听身后', walk: '移动', left: '向左转', right: '向右转', down: '低头看', up: '抬头看', adjust: '挪一小步，等黄框亮起' },
  previousPrint: '上一张', nextPrint: '下一张', retake: '重拍', gallery: '翻看已拍照片', savedPrints: (n, total) => '已拍 ' + n + ' / ' + total + ' 张',
  store: '相册备份', export: '导出备份', import: '读取备份', merge: '合并到相册', cancel: '取消',
  portable: '换设备时可以带走外婆的相册。备份里有照片、留言、故事进度和收集的结局。',
  combine: '只补上空位，保留本机已有的照片和选择。', merged: '相册已合并。', invalid: '读不到这本相册。请选择游戏导出的 JSON 备份。',
  noSpace: '浏览器未能保存。请先导出相册备份。', totals: (p, n, e) => p + ' 页 · ' + n + ' 张照片 · ' + e + ' 个结局',
  repaired: '重拍时跳过的照片，已保留原来的那张。', continueBook: '继续拍照',
  clues: {
    goodbye: '这回，少带一件有萤火虫的东西。到了岸边，给门单独拍一张。',
    together: '箱子里别全装童年的东西。试试从侧面拍，让门和外婆都留在画面里。',
    remember: '搬家时，跟着金色的萤火虫挑三样。带它们走过那扇门。',
    tomorrow: '拍完外婆先别走。靠近她，坐下来听完那支歌。',
  },
  settle: '放下相机，坐一会儿', resting: '听她唱完这首歌，走动就能起身。', stayed: '今天不赶路了。', sits: '你没走，我就多唱了一遍。',
  postscript: {
    title: '夹在封底的信', sign: '外婆', save: '保存这封信',
    answer: {
      home: '你拍的那间屋，窗户上有个小手印。我擦了半扇，剩下那半扇没舍得。',
      boat: '你寄来的小船，我搁在碗橱上了。下回写信，记得给它画根拴船的绳。',
      helmet: '那顶帽子我认得。你小时候戴上它，得用两只手扶着，才看得见路。',
      moon: '我把你拍的月亮举到窗前。那天晚上，咱们家有两个月亮。',
      blank: '有件事忘了跟你说。那把红椅子，后来接上的那条腿，是你量的。',
    },
    goodbye: '门口那块松砖底下，钥匙还在老地方。回来晚了，轻点开门。猫睡得浅。',
    together: '相片洗出来，多洗一张。猫老在玻璃上挠，以为咱俩在里头。',
    remember: '你的小名我写在钟背面了。你别翻。我还想自己再叫你一声。',
    tomorrow: '明天从你接上的那一句唱起。我带两个橘子，你腾只手出来。',
  },
  endings: {
    goodbye: ['再见', '门关上了。走出好远，我还听得见她叫我把门带上。'],
    together: ['一起回家', '我给她留了半张照片的位置。她往边上挪了挪，给猫也留了点。'],
    remember: ['我记得你', '收音机报了六点。猫跳上钟，拨慢了五分钟。她忽然叫出了我的小名。'],
    tomorrow: ['明天见', '天黑了，她唱错了两句。我接了下去。她说，明天还坐这儿。'],
  },
  candles: (n) => '还剩 ' + n + ' 根', packed: (n) => '已装好 ' + n + ' / 3', secrets: (n) => '童年的微光  ' + n + ' / 3',
  stand: '站到红椅子旁的光圈里', face: '看着外婆，站稳', cheese: '笑一个。', hers: '外婆拍的', turns: '外婆把相机接了过去。',
  pad: '左摇杆走，右摇杆看，扳机变焦，A 拍照，Y 坐下，菜单键暂停。', inertia: '镜头惯性', grid: '三分构图线', angle: 'I / K 抬头、低头', hint: '看提示', endingsLabel: '已收集的结局',
  before: ['外婆开始忘事了。', '她说，东西都在湖里，让我去拍。', '可是湖里的东西，一转眼就变了。', '只有最后一张照片里的，留得住。'],
  ready: '外婆，照片洗好了。', end: '完', both: '这张里有门，也有她。', alone: '这张里，只有门。',
  // an old rowing song; every child knows how it goes on
  song: ['摇啊摇，摇到外婆桥……', '外婆叫我好宝宝。'],
  held: '照片也留不住他们。', think: '不对，我再想想。', nothing: ['拍的什么呀，都是水。', '空的。'], seen: ['这张看过了。', '看过了，看过了。'], what: ['这个叫什么来着？', '这是什么？', '摇啊摇，摇到外婆桥……后面是什么来着？', '……我见过的。'],
  names: { fullmoon: '满月', hen: '母鸡', sewing: '缝纫机', radio: '收音机', thermos: '热水瓶', helmet: '帽子', kid: '你', granny: '外婆', sitter: '外婆', girl: '小姑娘', boy: '哥哥', soldier: '哥哥', angler: '哥哥', grandpa: '外公', table: '桌子', boat: '船', house: '房子', tree: '树', stairs: '楼梯', plinth: '石头', wick: '蜡烛', hat: '帽子' },
  rollTitle: '没洗的那卷', rollIntro: '相机背盖里还藏着一卷。上面是外婆的字。', rollN: (n) => '番外　' + n + ' / 3',
  rollNext: '下一段底片', rollEnd: '把底片夹进相册', rollOpen: '翻看番外', rollBack: '回到相册', rollSave: '保存番外',
  rollNote: '纸袋背面还有一行小字。要是咱俩一样大就好了。放了学，我带你去坐船。',
  blanks: (n) => '还缺 ' + n + ' 张', fillPage: (n, name) => '补拍第 ' + n + ' 页　' + name, findBlanks: '只看缺照片的页', showAll: '显示全部',
  pages: {
    broadcast: {
      name: '试音', cover: '六点整，外婆的声音就会从蓝盒子里传出来。',
      asks: [
        ['喂，喂。听见我了吗？', '你把耳朵贴在收音机上，悄悄回了声，听见啦。', '把蓝色收音机完整地拍下来。'],
        ['快到点了，让我看清楚。', '六点的船要开了。那时候，报船讯是我的活儿。', '向右找红钟，走近或放大，让它占到半个画面。'],
        ['谁挤在钟和收音机中间，跟我抢话筒？', '我一说末班船，它就喵一声。全岛的人都等着听。', '转身再回头，往后退，把收音机、猫和钟一起拍下来。'],
      ],
      says: { blue: '蓝盒子，有个拧得动的小圆钮。', near: '我可看不清这么小的字。', right: '收音机旁边那座红钟。', turn: '它怕生，先别看它。', wide: '往后一点，别把谁落下。' },
    },
    ferry: {
      name: '末班船', cover: '报完船讯，外婆才有空上船。',
      asks: [
        ['今天开的是小黄船。', '船老大说，等一等，还有个客人。', '找到黄色的小船，把整条船拍下来。'],
        ['它在水底下招手呢。', '弯弯的，比船还像船。', '走到月亮跟前，低头只拍水中的倒影。'],
        ['给月亮留个座。', '我和月亮一人坐一头。这下船就平了。', '回到船前，往左后方退，让远处的月亮落进船舱。'],
      ],
      says: { boat: '小黄船，还没离岸。', high: '上边那个不坐船。', water: '低头看看水里。', apart: '再挪一步，别让它掉水里。', back: '隔着船去看月亮。' },
    },
    window: {
      name: '小窗', cover: '船靠了岸。那扇窗里，外婆居然跟我一样高。',
      asks: [
        ['穿红衣服的，是我。', '辫子是自己梳的。你看，两边不一样长。', '让红衣女孩站在红框里面，拍下整扇窗。'],
        ['从我这边看，换你站在窗里。', '你的黄雨衣，我一眼就认得。', '穿过红框，回头把黄雨衣的小孩拍在框里。'],
        ['咱俩上的是同一所小学。', '差了五十八届。就这一回，咱们一起放学。', '往窗户侧面走远一点。让红框变成一道细线，两个孩子一边一个。'],
      ],
      says: { girl: '我在窗户那边。', other: '绕到我这头来。', kid: '穿黄雨衣的那个。', edge: '窗框再窄一点，像书脊一样。', both: '从侧面看，就能看见咱俩了。' },
    },
    chair: {
      name: '椅子', cover: '她说，先从小时候拍起。',
      asks: [
        ['这把椅子是我的。', '对，就是它。有一条腿是后来接上的。', '就在你面前。点击拍照。'],
        ['我还有只猫。', '叫什么来着……就叫猫。', '没有猫？转过头，再转回来。'],
        ['椅子是我的，坐的总是它。', '我站着，它坐着。就这么过了九年。', '近的大，远的小。往后退，让远处的猫落在椅子上。'],
      ],
      says: { nocat: '猫呢？', notcat: '那是{a}。我说的是猫。', other: '{a}也坐过？我不记得了。', back: '椅背挡着它了。你到边上去看。', apart: '离那么远做什么，它就坐在上面。', nochair: '是它。椅子呢？', empty: '空着的时候可不多。' },
    },
    moons: {
      name: '两个月亮', cover: '她有过一个哥哥。以前没听她说过。',
      asks: [
        ['那时候一到晚上，就有两个月亮。', '天上那个是他的，水里那个是我的。', '往后退，让天上和水里的都进来。'],
        ['哥哥踮起脚，就能摸到他那个。', '他说，凉的。', '月亮要比他远。前后左右走一走，直到它落在他手心里。'],
        ['我那个我够不着。他就坐在船上，给我钓。', '钓了一晚上，一条鱼也没有。', '她的月亮在水里。让倒影落到鱼钩上。'],
      ],
      says: { half: '还有一个，在水里。', one: '还有一个呢？', other: '{a}谁都摸得到。', almost: '还差一点点。', noboy: '月亮是它。哥哥呢？', nomoon: '他手里什么也没有。', sky: '那是天上那个，是他的。我的在水里。', bare: '钩子上什么也没有。', nobody: '谁去钓呢？' },
    },
    helmet: {
      name: '帽子', cover: '说到这里，她停了很久。',
      asks: [
        ['他越走越小，最后比猫还小。', '我没哭。猫叫了一晚上。', '他远，猫近。把他们放进同一张。'],
        ['他的椅子我一直留着。坐过的，只有月亮。', '它倒是天天来。', '到椅子侧面去，让远处的月亮落在椅面上。'],
        ['后来帽子回来了。我在里面种了棵树。', '现在比他高了。', '走到帽子跟前，让远处的树干对准它。'],
      ],
      says: { bigger: '那时候他还没走。要再小一点。', alone: '是他。跟谁比呢？', stayed: '猫没走。走的是他。', other: '那是他的位子。', back: '椅背挡着了。你到边上去看。', almost: '坐上去，别客气。', empty: '还空着。', nochair: '它来了。椅子呢？', apart: '种在里面，不是种在外面。', bare: '里面是空的。', where: '长在哪儿的，你得拍出来。', hats: '那些是别人家的。', other2: '我种的是树。' },
    },
    water: {
      name: '水来了', cover: '我在地图上找过那个村子。那里是一片湖。',
      asks: [
        ['一家一条船，只能带三样。', '我妈说，带用得着的。我们带了{a}、{b}和{c}。', '船要在画面里，再加上正好三样东西。带什么随你。'],
        ['猫不肯上船。它跑到最高的地方去了。', '天亮它自己游过来的。一身水，谁也不理。', '先拍下猫，再站到屋顶和它连成一线的地方。'],
        ['我们家？就在楼下。', '门没锁。万一他回来呢。', '只拍水里的楼梯，水面上的别拍进去。'],
      ],
      cat: '猫又跳下船，跑到最高的地方去了。',
      says: { noboat: '船呢？', toomany: '多了，船要沉的。', more: '还能再带。', half: '拍全了再走。', other: '{a}不怕水，猫怕。', roof: '再高一点，在屋顶上。', low: '那儿马上就淹了。', nocat: '房子还在。猫呢？', up: '那是楼上。', part: '再往下看。', house: '那是别人家。' },
    },
    grandpa: {
      name: '你外公', cover: '说起外公，她笑了。',
      asks: [
        ['你外公一上船，湖水也跟着上来了。', '我就没见过这么大块头的人。', '他块头大。让远处最大的那个坐进近处的船里。'],
        ['他的脸又圆又亮，隔着湖我都看得见。', '不好意思的时候，更亮。', '先拍下满月，再站到它和外公连成一线的地方。'],
        ['结婚那天，蜡烛有，火柴没有。', '天一黑它就灭了。也没关系。', '走到蜡烛这一边，让太阳落在烛芯上。'],
      ],
      says: {
        in_flamingo: '他哪有这么瘦。', in_snowman: '他可不怕热。', in_whale: '也没有这么大。', in_octopus: '他就两只手，还老打翻东西。', in_clock: '他从来不准时。', in_egg: '那时候他还没出生呢。', in_lamp: '他没这么亮堂。', in_moon: '月亮坐的是我哥那把椅子。', in_fullmoon: '脸像。别的不像。', in_cat: '那是猫。', almost: '坐进去，别站在边上。', empty: '空船才不会往下沉。', noboat: '是他。船呢？', him: '他拍照的时候才这么站着。',
        as_moon: '瘦了。', as_clock: '圆是圆，可他从来不准时。', as_lamp: '亮是亮，不够圆。', as_egg: '圆是圆，不够亮。', as_snowman: '白了点。', as_elephant: '那是坐船的时候。', as_octopus: '哎哟。', as_whale: '……别闹。', face: '脸，脸要对上。', dark: '是他。可是脸没这么暗。', nohim: '亮的是它。人呢？', near: '快点着了。', unlit: '还没点着呢。', sun: '借它用一下就好了。',
      },
    },
    dinner: {
      name: '开饭了', cover: '她掰着手指头数，数了好几遍。',
      asks: [
        ['一人一把椅子，不多不少。', '喊一声开饭，就都冒出来了。', '每回一次头就多一只。等到和椅子一样多，全拍进去。'],
        ['后来我一回头，就少一个。最后那个，我没敢回头。', '那个就是你妈妈。', '只剩一个的时候，先拍，再转头。'],
        ['他们现在，都住在电话里。', '一到过年，里面可挤了。', '让远处的兔子站到电话上。'],
      ],
      says: { standing: '有人没坐的。', missing: '还有人没来。', few: '不止这几把椅子。', nobody: '菜都要凉了。', kids: '坐下，都坐下。', notyet: '那时候还早。', others: '边上还有呢。', gone: '都走了？不对，我再想想。', other: '喂？你是谁呀？', almost: '在电话里，不在外边。', silent: '没人说话。', kid: '站那么远，我听不见。' },
    },
    you: {
      name: '你', cover: '这一页是我。',
      asks: [
        ['你刚来的时候，跟猫一样高。', '还跟它抢椅子。', '看住他，别转头，先拍下来。再走近走远，让他和猫一样高。'],
        ['一转眼，你就比我高了。', '也不知道吃什么长的。', '转一次头，他就长一截。'],
        ['再一转眼……', '没事，你忙你的。', '只拍外婆一个人。'],
      ],
      says: { tall: '那时候还没这么高。', small: '也没这么小。', nocat: '跟猫比一比。', nokid: '你呢？', her: '拍我做什么，拍你。', notyet: '还没我高。', nome: '跟谁比呢？', gone: '你跑哪儿去了？', still: '……还在呢。', where: '我还在这儿。' },
    },
    names: {
      name: '那个什么', cover: '今天，她管我叫哥哥。',
      asks: [
        ['那个……什么，坐在那个什么上面。', '对对对，{a}坐在{b}上面。我记得清清楚楚。', '什么都行。让远处的看起来坐在近处的上面。'],
        ['水里有个小姑娘。谁家的？', '长得真像我。', '低头，只拍水里那个。'],
        ['哥，你后来去哪儿了？', '', '雾里有房子，有船，有帽子，还有月亮。拍哪样，就是哪个回答。'],
      ],
      answers: { home: '……回来就好。饭还热着。', boat: '……船慢。不急，我等着。', helmet: '……嗯。我知道的。', moon: '……那么远啊。看得见我吗？' },
      says: { two: '谁坐在谁上面来着……', one: '还有一个，在它下面。', none: '就在嘴边，说不出来。', old: '这个老太太我不认识。我说水里那个。', part: '再往下，在水里。', which: '到底是哪个？', far: '看不清，走近点。', you: '我问的是你。' },
    },
    letter: {
      name: '回信', cover: '她把照片翻过来。“替我给哥哥回封信。”',
      asks: [
        ['信封上，给我画上老房子。', '门口那块砖是松的。他知道底下放着钥匙。', '往左走几步，把房子装进红框里。'],
        ['翻个面。把我和哥哥也装进去。', '那年照相要钱。我们俩就照过这一张。', '走到红框另一边，回头看。让两个孩子一起站在框里。'],
        ['还差一张邮票。圆的，烫手的。', '贴好了。趁天没黑，快寄吧。', '回到有孩子的这一边，对着太阳，让它落在红框里。'],
      ],
      replies: {
        boat: ['信封上，给我画条小船。', '船头朝这边。他回来就不绕路了。', '往左走几步，把船装进红框里。'],
        helmet: ['信封上，画他那顶帽子。', '里面缝着我的名字。那时候我刚学会写。', '往左走几步，把白帽子装进红框里。'],
        moon: ['信封上，画他那个月亮。', '他看见了，就知道是水里那个寄的。', '往左走几步，把月亮装进红框里。'],
      },
      says: { apart: '再挪挪，别画到信封外头去。', bare: '红框是信封。上面还空着。', frame: '信封呢？红的那个。', almost: '往中间站站。两个人都要拍全。', pair: '在红框那头拍，才装得下。', back: '翻个面呀。走到框那头去。', near: '再挪一点，别把邮票贴歪了。', stamp: '太阳下山，今天就寄不成了。' },
    },
    portrait: {
      name: '合影', cover: '她把相册从头翻了一遍。你长大以后的照片呢？',
      asks: [
        ['穿黄衣服、拿相机的那个，走近点。', '怎么老躲在相机后头。', '走近黄衣服的摄影师，把人拍全。'],
        ['低头。你那件小雨衣还穿得下吗？', '袖子是我放长的。你转过去，我也理理头发。', '走到摄影师跟前，低头，只拍水里的孩子。'],
        ['转过去数一声，再回来。四个人，拍全了。', '这回好了。我小时候也跟你玩过了。', '背对摄影师再转回来。往后退，稍微低头，把两个人和两个倒影都拍全。'],
      ],
      says: { far: '站那么远，叫我怎么看。', yellow: '拿相机的，穿黄衣服。', old: '这个长大了。小的在水里。', part: '小雨衣，别把袖子剪了。', turn: '不许偷看。背过身去，我就来。', half: '还有两个小的，在水里呢。', one: '往后退退，给我也留个地方。', here: '在这儿呢。黄衣服旁边。' },
    },
    birthday: {
      name: '生日', cover: '我问外婆多大了。她说，看蛋糕。', asks: [
        ['先数数，蛋糕上有几根蜡烛？', '三根。你三岁那年死活不肯吹，说吹了就黑了。', '靠近红蛋糕，把蜡烛和盘子一起拍全。'],
        ['等剩一根的时候，替我拍下来。', '你留了一根，说是给我照路的。', '转身背对蛋糕，再回来看它。每次少一根，剩一根时拍下蛋糕。'],
        ['分一半给馋嘴的那个。', '它舔掉了奶油。你说不算，给它又切了一块。', '往后退，把黄猫和蛋糕一起拍全。'],
      ], says: { near: '再近一点，要数得清。', cake: '蛋糕还没端来？', again: '你转过身，我吹一根。', last: '留那一根就够了。', alone: '盘子边上少了谁？', hungry: '给它吃什么呢？' },
    },
    moving: {
      name: '搬家', cover: '小时候从水里带出来的东西，这回轮到我挑了。', asks: [
        ['箱子不大。先挑一样，放在正中间。', '头一样是{a}。', '把想带走的东西对准画面中心，拍一样算一样。'],
        ['再挑一样，换个方向找找。', '还有{a}。', '转头看周围，选一样没拍过的。金色萤火虫还认得童年的东西。'],
        ['还放得下一样。想好了？', '最后是{a}。好，咱们走。', '第三样选好就封箱。猫、收音机和钟，各藏着一段童年的事。'],
      ], says: { kept: '这个已经装进去了。', near: '再往正中间挪一点。', empty: '你脚边那一圈，都是咱家的。' },
      memories: { cat: '猫没装箱。它自己钻进去的。', radio: '你小时候，非要打开后盖，给唱歌的人送水。', clock: '你把钟拨慢五分钟，说这样我就能多抱你一会儿。' },
    },
    herturn: {
      name: '换我来拍', cover: '洗到最后，胶卷上还剩两格。那天，她把手伸向我。', asks: [
        ['怎么每一张都是我？再拍一张，相机就给我。', '去，站到红椅子旁边。', '拍清楚蓝衣服的外婆，把相机交给她。'],
        ['看着我。站好，笑一个。', '你三岁的时候，我就是这么看你的。', '走进红椅子旁的金色光圈，面向外婆站稳三秒。她会按快门。'],
      ], says: { near: '近一点，我接不着。', over: '在这边。相机给我。' },
    },
    shore: {
      name: '岸上', cover: '她说，今天走到岸边就好。',
      asks: [
        ['给我也拍一张吧。', '拍好了？那回去吧，天要黑了。', '走近一点。'],
        ['', '', '门也会变。拍下来，它才留得住。或者走到外婆身边，陪她坐一会儿。'],
      ],
      says: { far: '近一点，我又不咬人。', me: '拍我，拍我。', both: '还看我做什么。走吧。' },
    },
  },
  // her word on anything else that turns up in a picture
  any: {
    lamp: '省着点用电。', thermos: '当心烫。', cactus: '这个不用管，死不了。', radio: '声音开小点。', hen: '今天还没下蛋。', cat: '又胖了。', candle: '又停电了？', owl: '大半夜的，不睡觉。', streetlamp: '我们那儿没有这个。', clock: '几点了？该吃饭了。', sewing: '你那条裤子就是它做的。', elephant: '跟你外公似的。',
    cake: '谁过生日？', octopus: '这么多手，来帮我择菜。', fullmoon: '十五了？', moon: '天黑了，早点回来。', flamingo: '站着也能睡？', whale: '这湖里还有这个？', egg: '这么大，够吃一个礼拜。', snowman: '穿这么点，不冷啊？', house: '那是谁家？', tree: '夏天都在下面乘凉。', boat: '别乱动，会翻的。', chair: '坐，别站着。', phone: '响了你就接啊。',
    granny: '拍我做什么。', kid: '雨衣穿上，要下雨了。', soldier: '……', hat: '那是别人家的。', helmet: '里面是空的。', boy: '那是我哥。', angler: '嘘，鱼都让你吓跑了。', grandpa: '他那天穿的是新衬衫。', table: '先洗手。', stairs: '慢点走。', door: '把门带上，进风。', rabbit: '哎，别跑。', wick: '还没点着呢。', plinth: '坐那上面凉。', sitter: '拍好了没有？',
  },
};

const en = {
  start: 'Start', goOn: (n, name) => `Go on. Page ${n}, ${name}`, look: 'Open the album', pageN: (n) => `Page ${n}`, next: 'Turn the page', last: 'To the last page', again: 'Take this page again', savePage: 'Save this page', saveAll: 'Save the whole album', album: 'Grandma’s album',
  albumSub: 'Fourteen pages, forty pictures.', lists: 'Twelve short lists', listsSub: 'No story. Photograph what it says on the slip.', skip: 'Skip this picture', skipped: 'Never mind, if it won’t come back.', blank: 'Can’t remember', lost: 'Pictures you took are kept. Any page can be taken again.',
  flip: 'Turn over', front: 'See the photo', ink: 'In her handwriting', note: 'Open a print and turn it over.', unwritten: 'Nothing written on this one.',
  zoomStep: 'Change zoom level', quickHint: 'Press H or gamepad X for a hint.', tapHint: 'Tap ? for a hint or the number beside the shutter to zoom.',
  takeIt: 'Yellow frame! Click or press Space.', tapIt: 'Yellow frame! Tap the red shutter.', padIt: 'Yellow frame! Press A.',
  findChair: 'Fit the whole red chair in the frame.', findCat: 'Look away, then turn back.', walkDoor: 'Walk through the door to turn the page.', alignCat: 'Step back until the cat lines up with the seat.',
  waitPrint: 'Developing…',
  bearings: { wide: 'Zoom out to 1×', away: 'Turn away and listen.', walk: 'Move', left: 'Turn left', right: 'Turn right', down: 'Look down', up: 'Look up', adjust: 'Try one small step.' },
  previousPrint: 'Previous photo', nextPrint: 'Next photo', retake: 'Retake', gallery: 'Browse photos', savedPrints: (n, total) => n + ' / ' + total + ' photos',
  store: 'Album backup', export: 'Export backup', import: 'Open backup', merge: 'Merge albums', cancel: 'Cancel',
  portable: 'Take Grandma’s album to another device. The file includes your prints, her notes, story progress and endings.',
  combine: 'Only fill gaps. Photos and choices already on this device will stay.', merged: 'Albums merged.', invalid: 'Choose a JSON backup exported from this game.',
  noSpace: 'The browser could not save. Export an album backup before leaving.',
  totals: (p, n, e) => [p + (p === 1 ? ' page' : ' pages'), n + (n === 1 ? ' photo' : ' photos'), e + (e === 1 ? ' ending' : ' endings')].join(' · '),
  repaired: 'The original prints fill the spaces you skipped.', continueBook: 'Keep taking pictures',
  clues: {
    goodbye: 'Leave one of the firefly objects behind. On the shore, photograph the door on its own.',
    together: 'Leave one firefly object behind. Walk to one side and frame Grandma and the door together.',
    remember: 'Follow the golden fireflies when you pack. Take all three memories through the door.',
    tomorrow: 'After her portrait, step closer and sit with her until the song ends.',
  },
  settle: 'Put the camera down and sit', resting: 'Listen to the end of her song. Move to get up.', stayed: 'We had time to sit.', sits: 'You stayed. So I sang it again.',
  postscript: {
    title: 'A letter inside the back cover', sign: 'Grandma', save: 'Save the letter',
    answer: {
      home: 'There’s a little handprint on the window of that house. I washed half the glass. I couldn’t bring myself to do the rest.',
      boat: 'I put your boat on top of the cupboard. Next time you write, draw me a bit of rope to tie it up with.',
      helmet: 'I know that helmet. You used to hold it up with both hands so you could see where you were going.',
      moon: 'I held your picture of the moon up to the window. For a minute there we had two.',
      blank: 'I forgot to tell you something. That new leg on the red chair? You measured it yourself.',
    },
    goodbye: 'The key’s still under the loose brick by the door. Come in quietly if you’re late. The cat’s a light sleeper.',
    together: 'Get an extra print, will you? The cat keeps scratching at the glass. She thinks we’re in there.',
    remember: 'I wrote your nickname on the back of the clock. Don’t turn it over. Let me say it once more on my own.',
    tomorrow: 'Tomorrow we’ll start with the line you sang for me. Keep one hand free. I’m bringing two oranges.',
  },
  endings: {
    goodbye: ['Goodbye', 'The door clicked shut. Halfway down the road I could still hear her telling me to close it.'],
    together: ['Home together', 'I saved her half the picture. She moved over to make room for the cat.'],
    remember: ['I remember you', 'Six on the radio. The cat set the clock back five minutes. She called me by my childhood name.'],
    tomorrow: ['See you tomorrow', 'It got dark. She lost two lines and I sang them for her. Same place tomorrow, she said.'],
  },
  candles: (n) => n === 1 ? 'One candle left' : n + ' candles left', packed: (n) => 'Packed  ' + n + ' / 3', secrets: (n) => 'Firefly memories  ' + n + ' / 3',
  stand: 'Find the circle by the red chair', face: 'Face Grandma and stand still', cheese: 'Smile.', hers: 'Taken by Grandma', turns: 'She took the camera from my hands.',
  pad: 'Left stick to walk, right to look, triggers to zoom, A to shoot, Y to sit, Menu to pause.', inertia: 'Camera inertia', grid: 'Rule of thirds grid', angle: 'I / K to look up or down', hint: 'Show hint', endingsLabel: 'Endings found',
  before: ['My grandma has started to forget things.', 'It’s all still in the lake, she says. Go and take pictures.', 'But nothing in the lake stays what it is. Look away, and it’s something else.', 'Only what is on my last photograph stays.'],
  ready: 'Grandma, the pictures are ready.', end: 'The end', both: 'The door is in the picture, and so is she.', alone: 'Only the door is in the picture.',
  song: ['Row, row, row your boat, gently down the stream…', 'Life is but a dream.'],
  held: 'The photograph doesn’t hold them.', think: 'No, wait. Let me think.', nothing: ['What’s this? It’s all water.', 'There’s nothing on it.'], seen: ['You showed me that one.', 'I’ve seen that one.'], what: ['What do you call this again?', 'What is that?', 'Row, row, row your boat… how does it go on?', '…I’ve seen that before.'],
  names: { fullmoon: 'full moon', hen: 'hen', sewing: 'sewing machine', radio: 'radio', thermos: 'thermos flask', helmet: 'helmet', kid: 'you', granny: 'Grandma', sitter: 'Grandma', girl: 'girl', boy: 'brother', soldier: 'brother', angler: 'brother', grandpa: 'grandfather', table: 'table', boat: 'boat', house: 'house', tree: 'tree', stairs: 'stairs', plinth: 'stone', wick: 'candle', hat: 'helmet' },
  rollTitle: 'One Last Roll', rollIntro: 'There was still a roll in the camera. I knew the handwriting.', rollN: (n) => 'Extra　' + n + ' / 3',
  rollNext: 'Develop the next strip', rollEnd: 'Tuck the film into the album', rollOpen: 'Browse photos', rollBack: 'Back to the album', rollSave: 'Save this roll',
  rollNote: 'On the back of the envelope she’d written, “I wish we were the same age. I’d take you on the ferry after school.”',
  blanks: (n) => n === 1 ? '1 missing photo' : n + ' missing photos', fillPage: (n, name) => 'Revisit page ' + n + ' · ' + name, findBlanks: 'Show gaps', showAll: 'Show all',
  pages: {
    broadcast: {
      name: 'Sound check', cover: 'At six sharp, Grandma’s voice came out of a little blue box.',
      asks: [
        ['Testing, testing. Can you hear me?', 'You put your ear to the radio and whispered, “I can.”', 'Get the whole blue radio in the picture.'],
        ['Nearly time. Let me see the dial.', 'Six o’clock. Time for the ferry. I used to read out the sailings.', 'Find the red clock on the right. Move closer or zoom in until it fills half the picture.'],
        ['Who squeezed in between the clock and the radio?', 'Every time I said “last ferry”, she’d meow. The whole island listened for it.', 'Look away and back. Step back until the radio, the cat and the clock all fit.'],
      ],
      says: { blue: 'The little blue box with the knob.', near: 'I can hardly read those numbers.', right: 'The red clock by the radio.', turn: 'She’s shy. Look away for a bit.', wide: 'Back up a little. Someone’s missing.' },
    },
    ferry: {
      name: 'The last ferry', cover: 'Grandma always caught the boat she’d just announced.',
      asks: [
        ['It’s the little yellow boat tonight.', 'Hold on, said the skipper. One more passenger.', 'Fit the whole yellow boat in the picture.'],
        ['There, waving from under the water.', 'That lovely curve. More of a boat than the boat itself.', 'Walk up to the moon and tilt down until only its reflection is in the picture.'],
        ['Save a seat for the moon.', 'The moon at one end and me at the other. That kept us level.', 'Face the boat and step back and to the left until the moon sits in it.'],
      ],
      says: { boat: 'The yellow boat. Still at the dock.', high: 'The one up there isn’t coming.', water: 'Look down into the lake.', apart: 'A little further. Mind the water!', back: 'Keep the boat between you and the moon.' },
    },
    window: {
      name: 'The school window', cover: 'When we docked, I saw Grandma in the window. She was just my height.',
      asks: [
        ['That’s me in red.', 'I did those plaits myself. See how one’s longer?', 'Fit the girl in red inside the frame. Get the whole window in the shot.'],
        ['From my side I can see you.', 'I’d know that yellow raincoat anywhere.', 'Walk through the frame and turn back. Frame the child in yellow.'],
        ['We went to the same school, you and I.', 'Fifty-eight years apart. Just this once, we walked home together.', 'Walk well out to the side. Make the frame a thin line with a child on either side.'],
      ],
      says: { girl: 'I’m on the other side of the glass.', other: 'Come round to my side.', kid: 'The one in the yellow raincoat.', edge: 'As thin as the spine of a book.', both: 'Try the side. You’ll see us both.' },
    },
    chair: {
      name: 'The chair', cover: 'Start with when I was small, she said.',
      asks: [
        ['That chair is mine.', 'That’s the one. One of its legs is newer than the others.', 'It’s right in front of you. Click to take a picture.'],
        ['I had a cat, too.', 'Its name was… Cat. We just called it Cat.', 'No cat? Look away, then look back.'],
        ['It was my chair. Guess who was always in it.', 'It sat, I stood. Nine years like that.', 'Near things look big, far things small. Step back until the far cat lands on the chair.'],
      ],
      says: { nocat: 'Where’s the cat?', notcat: 'That’s the {a}. I said the cat.', other: 'The {a} sat there too? I don’t remember that.', back: 'The back of the chair is in the way. Go round to the side.', apart: 'What’s it doing over there? It sat on the chair.', nochair: 'That’s the cat. Where’s my chair?', empty: 'It was hardly ever empty.' },
    },
    moons: {
      name: 'Two moons', cover: 'She had a brother. She had never told me.',
      asks: [
        ['Back then there were two moons every night.', 'The one in the sky was his. The one in the water was mine.', 'Step back until both fit in, the one in the sky and the one in the water.'],
        ['My brother could touch his, if he stood on his toes.', 'He said it was cold.', 'The moon has to be further away than he is. Walk about until it lands in his hand.'],
        ['I couldn’t reach mine. So he sat in the boat and fished for it.', 'He fished all night. Not a single fish.', 'Her moon is the one in the water. Bring its reflection to the hook.'],
      ],
      says: { half: 'There’s another one, in the water.', one: 'And the other one?', other: 'Anybody can touch a {a}.', almost: 'Just a little more.', noboy: 'That’s the moon. And my brother?', nomoon: 'There’s nothing in his hand.', sky: 'That’s the one in the sky. That’s his. Mine is in the water.', bare: 'There’s nothing on the hook.', nobody: 'And who is doing the fishing?' },
    },
    helmet: {
      name: 'The helmet', cover: 'She was quiet for a long time before this one.',
      asks: [
        ['He got smaller and smaller, until he was smaller than the cat.', 'I didn’t cry. The cat did, all night.', 'He is far, the cat is near. Get them into one picture.'],
        ['I kept his chair for him. Only the moon ever sat in it.', 'It came every night, though.', 'Go to the side of the chair and let the far moon land on the seat.'],
        ['Then his helmet came back. I planted a tree in it.', 'It’s taller than he was now.', 'Go up to the helmet and line it up with the tree far behind it.'],
      ],
      says: { bigger: 'That’s before he left. Smaller.', alone: 'That’s him. Smaller than what, though?', stayed: 'The cat didn’t go anywhere. He did.', other: 'That’s his chair.', back: 'The back of the chair is in the way. Go round to the side.', almost: 'Go on, sit down.', empty: 'Still empty.', nochair: 'There it is. And the chair?', apart: 'In the helmet. Not next to it.', bare: 'There’s nothing in it.', where: 'You have to show what it’s growing in.', hats: 'Those belong to other families.', other2: 'It was a tree I planted.' },
    },
    water: {
      name: 'The water', cover: 'I looked for her village on a map. There is only a lake.',
      asks: [
        ['One boat for each family, and three things. No more.', 'Only what we need, Mum said. We took the {a}, the {b} and the {c}.', 'The boat has to be in the picture, and exactly three things with it. Which ones is up to you.'],
        ['The cat wouldn’t come. It went to the highest place there was.', 'At dawn it swam over by itself. Soaking wet. It wouldn’t look at anyone.', 'Hold on to a cat with a photograph. Then stand where a roof and the cat are in line.'],
        ['Our house? It’s just downstairs.', 'We left the door unlocked. In case he came back.', 'Only the stairs in the water. Keep the ones above it out of the picture.'],
      ],
      cat: 'Then the cat jumped off again and went to the highest place there was.',
      says: { noboat: 'Where’s the boat?', toomany: 'Too much. We’ll sink.', more: 'There’s room for more.', half: 'Get all of it in.', other: 'The {a} didn’t mind the water. The cat did.', roof: 'Higher up. On the roof.', low: 'That’ll be under water soon.', nocat: 'The house is still there. Where’s the cat?', up: 'That’s upstairs.', part: 'Further down.', house: 'That’s somebody else’s.' },
    },
    grandpa: {
      name: 'Your grandfather', cover: 'She laughed when she got to Grandpa.',
      asks: [
        ['When your grandfather got into the boat, so did the lake.', 'Biggest man I ever saw.', 'He was a big man. Let the biggest thing out there sit in the boat.'],
        ['He had a round, shining face. I could see it from across the lake.', 'It shone even more when he was shy.', 'Hold on to the full moon with a photograph. Then stand where it covers his face.'],
        ['On our wedding day we had a candle, but no matches.', 'It went out when it got dark. We didn’t mind.', 'Go to this side of the candle and let the sun land on the wick.'],
      ],
      says: {
        in_flamingo: 'He was never that thin.', in_snowman: 'He didn’t mind the heat.', in_whale: 'Not quite that big.', in_octopus: 'He only had two arms. He still knocked everything over.', in_clock: 'He was never on time.', in_egg: 'That’s before he was born.', in_lamp: 'He wasn’t that bright.', in_moon: 'The moon sits in my brother’s chair.', in_fullmoon: 'The face is right. The rest isn’t.', in_cat: 'That’s the cat.', almost: 'In the boat. Not next to it.', empty: 'An empty boat doesn’t sink.', noboat: 'That’s him. And the boat?', him: 'He only stood like that for photographs.',
        as_moon: 'He’s lost weight.', as_clock: 'Round, yes. But he was never on time.', as_lamp: 'Bright, yes. Not round.', as_egg: 'Round, yes. Not bright.', as_snowman: 'A little pale.', as_elephant: 'That’s him in the boat.', as_octopus: 'Goodness.', as_whale: '…Don’t be silly.', face: 'The face. Get the face right.', dark: 'That’s him. But his face was brighter.', nohim: 'That’s the shine. And the man?', near: 'It’s nearly lit.', unlit: 'It isn’t lit.', sun: 'If only we could borrow that.',
      },
    },
    dinner: {
      name: 'Dinner', cover: 'She counted on her fingers. She had to start again a few times.',
      asks: [
        ['A chair for each of them. Not one too many, not one too few.', 'You only had to shout ‘dinner’.', 'There’s one more every time you look back. When there are as many as chairs, get them all in.'],
        ['Later, each time I turned round there was one less. With the last one, I didn’t dare.', 'That one was your mother.', 'When there is only one left, take the picture before you look away.'],
        ['They all live in the telephone now.', 'It gets crowded in there at New Year.', 'Let the far rabbit stand on the telephone.'],
      ],
      says: { standing: 'Somebody has no chair.', missing: 'Somebody hasn’t come yet.', few: 'There were more chairs than that.', nobody: 'The food’s getting cold.', kids: 'Sit down, all of you.', notyet: 'That’s still the early days.', others: 'There are more, just outside the picture.', gone: 'All gone? No, wait. Let me think.', other: 'Hello? Who is this?', almost: 'In the telephone. Not outside it.', silent: 'Nobody’s saying anything.', kid: 'I can’t hear you from over there.' },
    },
    you: {
      name: 'You', cover: 'This page is me.',
      asks: [
        ['When you first came to me, you were as tall as the cat.', 'You fought it for the chair, too.', 'Keep your eyes on him and take a picture first. Then walk closer or further until he is as tall as the cat.'],
        ['I looked away for a second, and you were taller than me.', 'I don’t know what I was feeding you.', 'He grows every time you look away.'],
        ['I looked away again, and…', 'It’s all right. You’re busy.', 'Only Grandma. Nobody else.'],
      ],
      says: { tall: 'Not that tall. Not yet.', small: 'You weren’t that small, either.', nocat: 'Next to the cat.', nokid: 'And you?', her: 'Not me. You.', notyet: 'Still shorter than me.', nome: 'Taller than who?', gone: 'Where have you got to?', still: '…Still here.', where: 'I’m still here.' },
    },
    names: {
      name: 'What’s-its-name', cover: 'Today she called me by her brother’s name.',
      asks: [
        ['The, um… what’s-its-name. Sitting on the other what’s-its-name.', 'That’s it, the {a} on the {b}. I remember it perfectly.', 'Anything will do. Let something far look as if it sat on something near.'],
        ['There’s a little girl in the water. Whose is she?', 'She looks just like me.', 'Look down. Only the one in the water.'],
        ['Brother. Where did you go, in the end?', '', 'There is a house in the fog, and a boat, a helmet and the moon. The one you photograph is your answer.'],
      ],
      answers: { home: '…You’re home. Good. Dinner’s still warm.', boat: '…It’s a slow boat. No hurry. I’ll wait.', helmet: '…Yes. I know.', moon: '…That far. Can you see me from there?' },
      says: { two: 'Which one was on top of which…', one: 'There was another one, under it.', none: 'It’s on the tip of my tongue.', old: 'I don’t know that old woman. I mean the one in the water.', part: 'Further down, in the water.', which: 'Well, which is it?', far: 'I can’t make it out. Go closer.', you: 'I’m asking about you.' },
    },
    letter: {
      name: 'A reply', cover: 'She turned the print over. “Write back to my brother for me.”',
      asks: [
        ['Draw our old house on the envelope.', 'That loose brick by the door. He knows we keep the key under it.', 'Step left until the house fits inside the red frame.'],
        ['Turn it over. Put my brother and me on the back.', 'Pictures cost money then. We only ever had this one.', 'Walk through the frame and look back. Get both children inside it.'],
        ['We need a stamp. A round one, hot to the touch.', 'There. Hurry and post it before dark.', 'Go back to the children’s side. Catch the sun inside the red frame.'],
      ],
      replies: {
        boat: ['Draw a little boat on the envelope.', 'Point the bow this way. He’ll know the short way home.', 'Step left until the boat fits inside the red frame.'],
        helmet: ['Draw his helmet on the envelope.', 'I stitched my name inside. I’d just learnt to write it.', 'Step left until the white helmet fits inside the red frame.'],
        moon: ['Draw his moon on the envelope.', 'He’ll know it came from the one in the water.', 'Step left until the moon fits inside the red frame.'],
      },
      says: { apart: 'A little to the side. You’re drawing off the edge.', bare: 'The red frame is the envelope. Still blank.', frame: 'Where’s the envelope? The red one.', almost: 'Move over a bit. We both have to fit.', pair: 'Try taking it from the other side of the frame.', back: 'Turn it over. Walk through to the other side.', near: 'A little further. Mind the stamp goes on straight.', stamp: 'If the sun goes down we’ll miss the post.' },
    },
    portrait: {
      name: 'All four of us', cover: 'She went through the whole album. Where are the pictures of you all grown up?',
      asks: [
        ['You in yellow, with the camera. Come closer.', 'Always hiding behind that thing.', 'Walk up to the photographer in yellow. Keep the whole person in view.'],
        ['Look down. Does that little raincoat still fit?', 'I let the sleeves out. Turn around while I fix my hair.', 'Stand near the photographer and look down. Only the child in the water.'],
        ['Turn away, count to one, look back. Get all four of us.', 'There. I got to play with you when I was little, too.', 'Turn your back on the photographer, then look again. Step back and tilt down a little. Include both people and both reflections.'],
      ],
      says: { far: 'How can I see you from here?', yellow: 'The one in yellow with the camera.', old: 'That one’s grown up. Look in the water.', part: 'Mind you don’t cut the sleeves off.', turn: 'No peeking. Turn your back and I’ll come over.', half: 'You’ve left the little ones in the water.', one: 'Back up a bit. Leave room for me.', here: 'Here I am. Next to the one in yellow.' },
    },
    birthday: {
      name: 'Birthday', cover: 'I asked her how old she was. Count the candles, she said.', asks: [
        ['How many candles are on that cake?', 'Three. You wouldn’t blow them out when you turned three. You said it would get dark.', 'Move closer. Include the whole red cake, from the candles to the plate.'],
        ['Take one when there’s just one left.', 'You saved me one to light the way home.', 'Turn your back on the cake, then look again. Each time one goes out. Photograph the last one.'],
        ['Half for our greedy little friend.', 'It licked off all the cream. You said that didn’t count and cut it another slice.', 'Step back until both the yellow cat and the cake fit in the picture.'],
      ], says: { near: 'Closer. I need to count them.', cake: 'Where’s my cake?', again: 'Turn around and I’ll blow one out.', last: 'One is enough.', alone: 'Who’s missing by the plate?', hungry: 'What are you going to feed it?' },
    },
    moving: {
      name: 'Moving day', cover: 'The things she carried out of the flood. My turn to choose what to keep.', asks: [
        ['It’s a small case. Put one thing in the middle.', 'The {a} goes in first.', 'Centre one thing and photograph it to pack it.'],
        ['Something else. Look around.', 'And the {a}.', 'Look for something new. Fireflies remember things from your childhood.'],
        ['Room for one more. Are you sure?', 'The {a} goes on top. Ready.', 'Choose the last thing. The cat, radio and clock each hold a childhood memory.'],
      ], says: { kept: 'That’s packed already.', near: 'A little nearer the middle.', empty: 'Everything around you was ours.' },
      memories: { cat: 'Nobody packed the cat. It climbed in by itself.', radio: 'You tried to open the back to give the singer a drink of water.', clock: 'You set it back five minutes so I could hold you a little longer.' },
    },
    herturn: {
      name: 'My turn', cover: 'Two frames left on the roll. I remembered her holding out her hand.', asks: [
        ['All these pictures of me. One more, then give me the camera.', 'Go and stand by the red chair.', 'Photograph Grandma in blue to hand over the camera.'],
        ['Look at me. Stand still. Smile.', 'That’s how I saw you when you were three.', 'Stand in the gold circle by the red chair. Face Grandma for three seconds and she’ll take the picture.'],
      ], says: { near: 'Closer. I can’t reach it.', over: 'Over here. Let me have the camera.' },
    },
    shore: {
      name: 'On the shore', cover: 'Just as far as the shore today, she said.',
      asks: [
        ['Take one of me, too.', 'Got it? Then off you go, before it gets dark.', 'A little closer.'],
        ['', '', 'Doors change as well. Photograph the door to keep it, or step close to Grandma and sit with her.'],
      ],
      says: { far: 'Closer. I don’t bite.', me: 'Me. Take one of me.', both: 'What are you looking at me for? Go on.' },
    },
  },
  any: {
    lamp: 'Mind the electricity.', thermos: 'Careful, it’s hot.', cactus: 'Leave that one alone. Nothing can kill it.', radio: 'Turn it down a bit.', hen: 'No egg today.', cat: 'It’s put on weight again.', candle: 'Is the power out again?', owl: 'Up in the middle of the night, that one.', streetlamp: 'We never had one of those.', clock: 'What time is it? Time to eat.', sewing: 'That’s what made your trousers.', elephant: 'Just like your grandfather.',
    cake: 'Whose birthday is it?', octopus: 'All those arms. Come and help me with the beans.', fullmoon: 'Full already?', moon: 'It’s dark. Don’t be late.', flamingo: 'Can it sleep like that?', whale: 'We had those in the lake?', egg: 'That’ll do for a week.', snowman: 'Aren’t you cold, dressed like that?', house: 'Whose is that?', tree: 'We used to sit under it in summer.', boat: 'Sit still or you’ll tip it over.', chair: 'Sit down. Don’t just stand there.', phone: 'Well, pick it up if it rings.',
    granny: 'What are you taking pictures of me for?', kid: 'Put your raincoat on, it’s going to rain.', soldier: '…', hat: 'That belongs to another family.', helmet: 'There’s nothing in it.', boy: 'That’s my brother.', angler: 'Shh. You’ll scare the fish.', grandpa: 'He had a new shirt on that day.', table: 'Wash your hands first.', stairs: 'Mind the steps.', door: 'Shut the door, there’s a draught.', rabbit: 'Hey. No running.', wick: 'It isn’t lit.', plinth: 'Don’t sit there, it’s cold.', sitter: 'Are you done?',
  },
};

/** English dots sit on the line */
const dots = (x) => (typeof x === 'string' ? x.replace(/…/g, '...') : typeof x === 'function' ? x : Array.isArray(x) ? x.map(dots) : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, dots(v)])));
export const TALE = { zh, en: dots(en) };
export const tale = () => TALE[lang.id];

// The letter belongs to the current playthrough, even when the album holds several endings.
export function lastLetter(story, t = tale()) {
  if (!story.through || !t.endings[story.ending]) return null;
  const p = t.postscript;
  return [p.answer[story.answer] || p.answer.blank, p[story.ending], p.sign];
}
export function pageText(level) {
  const page = tale().pages[level.id], reply = page.replies?.[level.answer];
  return reply ? { ...page, asks: [reply, ...page.asks.slice(1)] } : page;
}
/** puts the names of things into a line */
export const words = (line, w) => (w ? line.replace(/\{(\w)\}/g, (_, k) => w[k] ?? '') : line);
