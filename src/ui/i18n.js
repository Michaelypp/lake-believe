// Every word in the game, in Chinese and English. Numbers come from core/kinds.js so text and rules can't drift apart.
import { KINDS as K, GEAR as G, CAMERAS as C, GROW } from '../core/kinds.js';

export const lang = { id: 'zh' };
export const EN_TITLE = 'What the Lake Remembers';
export const TITLE_COLORS = {
  湖里湖涂: ['red', 'yellow', 'blue', 'white'], 湖里: ['red', 'yellow'], 湖涂: ['blue', 'white'],
  What: ['yellow', 'white', 'blue', 'red'], the: ['white', 'yellow', 'blue'],
  Lake: ['yellow', 'blue', 'red', 'white'], Remembers: ['red', 'yellow', 'blue', 'white', 'red', 'yellow', 'blue', 'white', 'red'],
};
export function englishTitleRows(tall) {
  const words = EN_TITLE.split(' ');
  return tall ? [words.slice(0, 2), [words[2]], [words[3]]] : [words.slice(0, 3), [words[3]]];
}
export const pick = () => {
  const l = (navigator.languages || [navigator.language || 'en']).map((x) => x.toLowerCase());
  return l.some((x) => x.startsWith('zh')) ? 'zh' : 'en';
};

const pc = (x) => Math.round(Math.abs(x - 1) * 100);

const zh = {
  title: '湖里湖涂',
  tagline: '外婆开始忘记了。湖还记得。',
  colors: { red: '红', yellow: '黄', blue: '蓝', white: '白', black: '黑', kind: '同款', web: '蜘蛛丝', gray: '黑白' },
  kinds: {
    chair: ['椅子', '把', '没人坐过。'],
    lamp: ['台灯', '盏', '天黑了会自己亮。'],
    door: ['门', '扇', '开着的。后面什么也没有。'],
    tub: ['浴缸', '个', '水还是热的。'],
    cactus: ['仙人掌', '棵', '泡在水里也活得挺好。'],
    phone: ['电话', '部', '一直在响，没人接。'],
    whale: ['鲸鱼', '头', `每隔几秒跃出水面。腾空时拍到，分数 ×${K.whale.x}。`],
    cat: ['猫', '只', `你转头它也不走，它跟着你。每被拍一次 +${GROW + K.cat.grow} 分。`],
    elephant: ['大象', '头', `从不忘记。你转头回来它还在，还高兴得 +${K.elephant.joy} 分。`],
    rabbit: ['兔子', '只', '你每次转头回来，就多一只。'],
    goldfish: ['金鱼', '条', `盯着它 ${K.goldfish.secs} 秒，它会忘了自己是谁，变成旁边那位。`],
    egg: ['蛋', '颗', `一直看着它，${K.egg.secs} 秒后孵出一只恐龙（${K.dino.pts} 分）。`],
    ghost: ['幽灵', '个', '分很高，但别正眼看它。把它留在画面边上。'],
    candle: ['蜡烛', '根', `看得越久越亮，每秒 +${K.candle.rate} 分。`],
    snowman: ['雪人', '个', `越看越化，每秒 −${K.snowman.rate} 分。`],
    owl: ['猫头鹰', '只', '它在画面里时，你能看得更宽。'],
    clock: ['闹钟', '个', '它在画面里时，太阳走得慢一半。'],
    fridge: ['冰箱', '台', `给左右两边的东西保鲜：转头也不变，分数 ×${K.fridge.x}。`],
    flamingo: ['火烈鸟', '只', `站在画面最边上时，倍率 +${K.flamingo.add}。`],
    mirror: ['镜子', '面', '变成画面里和它对称的那样东西。'],
    streetlamp: ['路灯', '盏', '它右边的东西，分数算两次。'],
    hand: ['大手', '只', `它指着的东西，分数 ×${K.hand.x}。它会换方向。`],
    blackhole: ['黑洞', '个', `吞掉左右两样东西，分数按 ${K.blackhole.x} 倍算给自己。`],
    spider: ['蜘蛛', '只', '给画面里每两个相邻的东西，都拉上一条线。'],
    chameleon: ['变色龙', '只', '和所有颜色都算同色。'],
    octopus: ['章鱼', '只', '和所有东西都算同款。'],
    moon: ['月亮', '个', `太阳越低它越值钱，最多 ${K.moon.late} 分。`],
    signal: ['红绿灯', '个', `绿灯的时候拍，倍率 +${K.signal.add}。`],
    cake: ['蛋糕', '个', `用当天最后一张胶片拍它，倍率 +${K.cake.add}。`],
    hourglass: ['沙漏', '个', `拍到它，太阳往回走 ${K.hourglass.secs} 秒。`],
    vending: ['贩卖机', '台', `拍到它，+${K.vending.light} 时光。`],
    gift: ['礼物', '份', '拍到它，今天多一张胶片。'],
    ufo: ['飞碟', '架', '拍到后，把它右边的东西从世界上永远带走。'],
    copier: ['复印机', '台', '拍到后，把它左边的东西永远多印一份。'],
    dino: ['恐龙', '只', '刚孵出来的，还不知道自己灭绝了。'],
    eye: ['眼睛', '只', '你看着它的时候，太阳落得飞快。'],
    shadow: ['影子', '个', '照片里有它，总分减半。'],
    photographer: ['另一个人', '个', `也在拍你。和对方同时按下快门，总分 ×${K.photographer.x}。`],
  },
  gear: {
    wide: ['广角镜头', `视野 +${pc(G.wide.fov)}%，装得下更多东西。`],
    tele: ['长焦镜头', `视野 −${pc(G.tele.fov)}%，但总分 ×${G.tele.x}。`],
    fish: ['鱼眼镜头', `视野 +${pc(G.fish.fov)}%，但每样东西 −${G.fish.less} 分。`],
    redf: ['红滤镜', '红色的线，每条多 +1 倍率。'],
    yellowf: ['黄滤镜', '黄色的线，每条多 +1 倍率。'],
    bluef: ['蓝滤镜', '蓝色的线，每条多 +1 倍率。'],
    whitef: ['白滤镜', '白色的线，每条多 +1 倍率。'],
    mono: ['黑白胶片', `所有东西都算同色，每条线算 +${G.mono.k}。`],
    macro: ['微距环', `最靠画面正中的东西，分数 ×${G.macro.x}。`],
    golden: ['黄金时刻', `最后 ${G.golden.secs} 秒拍的照片，总分 ×${G.golden.x}。`],
    first: ['第一眼', `每天第一张照片，倍率 +${G.first.add}。`],
    last: ['最后一张', `每天最后一张胶片，总分 ×${G.last.x}。`],
    long: ['长曝光', `离上一张照片越久，倍率越高，最多 +${G.long.cap}。`],
    shaky: ['手抖', `转头转得飞快时按快门，倍率 +${G.shaky.add}。`],
    tripod: ['三脚架', `稳住 ${G.tripod.secs} 秒再拍，倍率 +${G.tripod.add}。`],
    yarn: ['毛线球', '挨在一起的两样东西，线算双倍。'],
    twins: ['双胞胎', `同款的线，每条算 +${G.twins.n}。`],
    loner: ['一个人', `没有任何连线的东西 +${G.loner.pts} 分。`],
    crowd: ['大合影', `画面里有 ${G.crowd.n} 样以上东西时，总分 ×${G.crowd.x}。`],
    sym: ['对称', `最左和最右能连上线时，倍率 +${G.sym.add}。`],
    four: ['四色', `四种颜色都在画面里时，倍率 +${G.four.add}。`],
    album: ['旧相册', `这一周每拍过 ${G.album.every} 张照片，倍率 +1。`],
    heart: ['偏心', `被拍过的东西，每次多涨 ${G.heart.grow} 分。`],
    note: ['便利贴', '你最后盯着正中看的那样东西，转头也不会忘。'],
    watch: ['怀表', `白天多 ${G.watch.secs} 秒。`],
    roll: ['备用胶卷', `每天多 ${G.roll.films} 张胶片。`],
    tidy: ['断舍离', `世界记得的东西，每比 ${G.tidy.base} 样少一样，倍率 +${G.tidy.k}。`],
    hoard: ['囤积癖', `世界每记得 ${G.hoard.every} 样东西，倍率 +1。`],
    still: ['倒影', `水里的倒影也算数：总分 ×${G.still.x}。`],
  },
  weather: {
    clear: ['晴', ''],
    fog: ['大雾', '画面两边看不清，不算数。'],
    upside: ['倒过来了', '今天重力搞错了方向。'],
    blink: ['犯困', '每 7 秒你会眨一次眼。眨眼也算没看见。'],
    solstice: ['冬至', '一年里最短的一天。'],
    rain: ['褪色雨', '颜色被雨冲掉了，同色的东西连不上线。'],
    wind: ['大风', '东西会被风吹着跑。'],
    meteor: ['流星雨', '被星星砸中的东西，会变成别的。'],
    eyes: ['被盯着', '湖里混进了三只眼睛。看着它，太阳就落得飞快。'],
    eclipse: ['日食', '只有画面中间看得见颜色。湖里还混进了两个影子。'],
    slip: ['记不住了', '今天，就算你一直看着，它们也会变。'],
  },
  holidays: { solstice: ['冬至', '一年里最短的一天，手要快。'], christmas: ['圣诞', '湖上下过一场雪。'], eve: ['跨年夜', '太阳一下山，就是明年。'], newyear: ['元旦', '今年的第一片湖。'], spring: ['春节', '红色的东西多了起来。'], valentine: ['情人节', '它们都是成双来的。'], fools: ['愚人节', '今天别信任何东西，包括重力。'], midautumn: ['中秋', '月亮全都来了。'], halloween: ['万圣夜', '有东西一直在看你。'] },
  days: ['', '周一', '周二', '周三', '周四', '周五', '周六', '周日'],
  dayN: (n) => `第 ${n} 天`,
  diary: ['', '湖上什么都有，只是什么都留不住。', '昨天那把椅子，今天大概是一头鲸鱼了。', '你发现，被拍过的东西会记得久一点。', '转头之前，先想好舍不舍得。', '有些东西只在你看着的时候存在。也许你也是。', '相册越来越厚，湖越来越轻。', '最后一天。太阳看起来不太对劲。'],
  diary2: ['', '又是周一。昨晚你把相机放在枕头边上睡的。', '昨天的照片还在。昨天的湖不在了。', '你试着倒着走路，想骗过它。没用。', '有一头大象认出了你。它谁都认得。', '你闭着眼睛站了一会儿，听见很多东西在换位置。', '相册比你先记起上周的事。', '太阳起得很晚，像是不太想来。'],
  diary3: ['', '他们说湖上什么都没有。你带了相机。', '有人问你在拍什么。你说，刚才那个。', '一把椅子要站多久，才算是在等人？', '你开始给每样东西起名字。转头就忘了。', '如果没有人看着，湖还是蓝的吗？', '你寄出去的照片，有人贴在了冰箱上。', '今天别太难过。照片拍得下来的，都不算没了。'],
  diaryMore: ['湖没有说你可以走。', '又一周。有些椅子开始认得你了。', '你已经不太确定，是谁在看谁。'],
  // on foot: name, what to know, and the photographs on the slip
  places: {
    shore: ['岸边', '凡是你看不见的，都会变。', ['一把椅子', '一只猫', '猫，走近了拍'], ['就在你面前。点击拍照。', '没有猫？转过身，再转回来。', '走到猫跟前，让它占满画面。']],
    memory: ['湖记得', '湖只记得你最后一张照片。照片里的东西，会一直等着你。', ['两只猫', '两样红色的', '三只猫'], ['看到一只就先拍下来，它会等着你。再去找另一只。', '先拍下红的，再转头换掉别的。', '画面里只留猫，拍一张，再转头。第三只会来的。']],
    tricks: ['借位', '近的大，远的小。站对了地方，大象也能坐船。', ['大象坐船', '火烈鸟上展台', '鲸鱼泡澡'], ['大象要远，船要近。站到它们连成一线的地方。', '往后退，展台会变矮，直到它的脚刚好站在上面。', '让浴缸挡住远处鲸鱼的下半身。']],
    rabbits: ['兔子', '兔子不会变。你每回头看一次，就多一只。', ['两只兔子', '六只兔子', '房子，不要兔子'], ['转过身，再转回来。', '多回几次头。', '换个方向拍房子，绕到后面也行。']],
    sun: ['接住太阳', '太阳很远，手很近。', ['太阳装进画框', '手心里的太阳', '用太阳点蜡烛'], ['站到画框的另一边，从里面看太阳。', '离手远一点，太阳才放得下。', '让火苗对准太阳，前后走走。']],
    columns: ['柱子', '被柱子挡住，也算看不见。', ['两根柱子中间的猫', '红黄蓝，从左到右', '一模一样的三个'], ['从两根柱子中间看过去。', '换个角度看，它们的顺序就变了。', '只拍一样的那两个，别的才会变。']],
    fog: ['大雾', '走远几步，它们就不算数了。', ['两盏路灯', '什么都没有', '大象和它的倒影'], ['先拍下一盏，再去找另一盏，别走远。', '走到湖边上，朝外看。', '离大象几步远，它和倒影才都放得下。']],
    whales: ['鲸鱼', '拍在同一张照片里的鲸鱼，会一起跳。', ['跳起来的鲸鱼', '鲸鱼跳过房子', '三头一起跳'], ['盯着它，等一会儿。', '站到房子和鲸鱼连成一线的地方，等它跳。', '把它们拍进同一张，就会一起跳。凑够三头。']],
    night: ['夜里', '幽灵怕人盯着看。用余光。', ['一个幽灵', '月亮停在屋顶上', '两个幽灵'], ['别把它放在画面中间。', '先拍下月亮，再站到屋顶和月亮连成一线的地方。', '拍下一个，它就不怕看了。再去找另一个。']],
    upside: ['倒过来', '今天，倒影才是正的。', ['火烈鸟和它的倒影', '一把正着的椅子', '两只正着的猫'], ['离远一点，两个才都放得下。', '只要倒影：把它本人移出画面。', '先拍下两只猫，再把它们本人移出画面。']],
    someone: ['还有一个人', '他看着的东西，也不会变。', ['湖上的另一个人', '他在拍你', '他在拍猫'], ['他在湖上走来走去。听快门声。', '站着别动，等他来拍你。', '先拍下一只猫，等他走过去。']],
    middle: ['湖心', '字也会变。', ['「湖」', '「湖里」', '「湖里湖涂」'], ['转几圈，字会来的。', '先拍下「湖」，再等「里」出现在它右边。', '拍下已经排好的，剩下的会变。']],
  },
  ui: {
    start: '开始这一周', again: '再来一周', resume: '接着这一周', daily: '今日的湖', stroll: '随便逛逛', book: '图鉴', settings: '设置', back: '返回', close: '关上', next: '去睡觉', tomorrow: '明天',
    loading: '正在往湖里放水…', nogl: '这个浏览器画不出这片湖。换一个支持 WebGL2 的浏览器试试（新版 Chrome、Edge、Safari、Firefox 都行）。',
    shutter: '快门', target: '今天要', left: '秒', films: '胶片', light: '时光', pts: '分', mult: '倍率', of: '/',
    enough: '今天够了', sunset: '太阳下山了', need: (n) => `还差 ${n}`, over: (n) => `多出 ${n}`,
    dayDone: '收工', leftover: '剩下的阳光', frames: '没用完的胶片', wage: '今天的工钱', vending: '贩卖机吐出来的', total: '一共',
    darkroom: '暗房', offers: '今晚能洗出来的', offerHint: '洗出来的东西会加进湖里；镜头和小配件一直生效。', pockets: '口袋', deck: '世界记得的东西', look: '看一看', wake: '点一下，睁开眼睛。', wakeTouch: '点一下，睁开眼睛。', forget: '忘掉一样', print: '多印一份', sell: '卖掉', buy: '买下', sold: '已带走', reroll: '换一批', full: '口袋满了，先卖掉一样',
    poor: '时光不够', forecast: '这周的天气', nextTarget: '明天要', free: '空口袋', forgetHint: '点一样东西，让世界永远忘掉它。', printHint: '点一样东西，让世界多记得一份。', shots: (n) => (n ? `拍过 ${n} 次` : '还没拍过'),
    lose: '太阳下山了', loseSub: (n) => `今天的照片还差 ${n} 分。`, loseNote: '没关系。反正湖也不记得。', win: '你记住了这一周', winNote: '照片从不转头。', endless: '继续住在湖上',
    stats: (a, b, c) => `转了 ${a} 圈，忘掉 ${b} 样东西，留下 ${c} 张照片。`, answered: (n) => `回了 ${n} 封信。`, best: '最好的一张', score: '这一周的总分', record: '新纪录', bestEver: (n) => `最高 ${n}`, reached: (d) => `到了${d}`,
    saveAlbum: '保存相册', savePhoto: '保存照片', copyText: '复制战绩', copied: '已复制', copyLink: '复制链接', linkCopied: '链接已复制', share: '分享', saved: '已保存', cantSave: '这里存不了图片，长按或右键图片保存。',
    dailyTitle: (n) => `今日的湖 第 ${n} 天`, dailySub: (s) => `所有人今天面对同一片湖。${s} 秒，5 张胶片，一次机会。`, dailyGo: '开始', dailyDone: '今天已经拍过了', dailyAgain: '再练一次（不计分）', dailyNext: '下一片湖', yourBest: '你的成绩',
    strollSub: '没有太阳下山，也没有分数。', strollHint: 'WASD 走，拖动看，点击拍照', startOver: '重来这一关', skipPlace: '先跳过这一关', time: '时间', weather: '天气', photo: '拍照',
    lookHint: '移动鼠标转头，点击按快门', lookTouch: '拖动画面转头，按圆钮拍照', dragHint: '拖动转头，空格按快门', pause: '停一下', resumeGame: '接着看', quit: '回到标题', clickToLook: '点一下画面，接着看',
    music: '音乐', sound: '音效', chatter: '说话声', talk: ['滋滋', '哔哔', '啾啾'], guide: '指路', guides: ['一直指', '问了再指'], language: '语言', sens: '转头速度', gyro: '用手机转身来转头', motion: '减少晃动', full: '全屏', reset: '清空存档', resetSure: '真的清空？再点一次', on: '开', off: '关',
    things: '东西', lenses: '镜头和配件', unseen: '还没见过', camera: '相机', locked: '还没解锁',
    credit: 'Michaelyp 的游戏', viewTitle: '有人给你看一张照片', viewSub: (n) => `这张 ${n} 分。你也来拍一张？`, viewGo: '去湖上',
    letter: '有人来信', letterDone: '谢谢你', letterPay: '回信里夹着的', week: '新的一周', resumeWeek: (d) => `接着这一周，${d}`,
    absentTitle: '你刚才没看着这里。', absentDay: (n) => `你走开了 ${n} 秒。湖上的东西全变了，太阳也往下走了一截。`, absentWalk: (n) => `你走开了 ${n} 秒。照片以外的东西全变了。`, absentTabs: ['趁你没看…', '它们在动', '别回头'], absentBack: '变了', stand: '站起来，用身体转头', standOn: '转身吧，湖就在你周围', standNo: '这台设备感觉不到转身',
    film: '做成视频', filmMaking: '正在冲洗这一周…', filmSave: '保存视频', filmNo: '这个浏览器录不了视频。', cantSaveFilm: '这里存不了视频。先点“再放一遍”，再在视频上右键或长按保存。', filmAgain: '再放一遍',
    picture: '今日的照片', pictureDay: (n) => `今日的照片 第 ${n} 天`, sameTitle: '拍一张一样的', sameSub: '同一片湖。等东西到齐，再站到同一个地方。', sameLine: '拍一张一样的', alike: (p) => `像 ${p}%`, closer: '东西齐了，再挪一挪。', sameHelp: ['照着背景，先找到拍这张的地方。', '对的先拍下来，再转头换掉不对的。', '前后左右挪一点，看着百分比。'], stillNeed: (a) => `还差${a.join('、')}`, original: '原来那张', yours: '你拍的', inRow: (n) => `连续 ${n} 天`, sendBack: '发回去', sendDay: '发给朋友', dare: '让朋友拍一张一样的', dareText: '你能拍出一张一样的吗？', dareCopied: '链接已复制，发给朋友吧', makeOne: '我也出一张', fromStart: '从第 1 关开始',
    setOut: '出发', placeN: (n) => `第 ${n} 关`, walkOn: (n, name) => `第 ${n} 关　${name}`, roll: '选关', rollSub: '一卷十二张。', seven: '七天挑战', sevenSub: '站在原地，太阳下山前拍够分数。晚上回暗房，用剩下的阳光换新东西。', wanted: '这一关要拍', openEyes: '点一下，睁开眼睛。',
    walkHint: 'WASD 走，鼠标看，点击拍照', walkKeys: 'WASD 走，Shift 跑，滚轮拉近。方向键也能转头，空格也能拍照。', zoomHint: '滚轮能拉近。画面外的，也算看不见。', zoomTouch: '两指张开能拉近。画面外的，也算看不见。', zoomRule: '画面外的，也算看不见。', walkTouch: '左手拖着走，右手拖着看', remember: '湖记得', doorBehind: '门开了，在你背后。', doorOpen: '门开了。', edgeSay: '再往外，就只有湖了。', got: (n) => `拍到了：${n}`, placeDone: (n) => `第 ${n} 关，拍齐了`, nextPlace: (n) => `下一关：${n}`, againPlace: '再拍一次', savePics: '保存照片', sharePlace: '发给朋友', placeLink: '链接已复制，朋友打开就是这一关',
    badge: ['拍齐了', (n) => `${n} 张以内`, (m) => `${m} 分钟以内`], used: (n, t) => `用了 ${n} 张，${t}`, lookAwayFirst: '转过头，再转回来。', lastPhoto: '湖只记得这一张。', letGo: '想让它们变，就再拍一张别的。', allStay: '照片里的全都会留下，不想要的也一样。', lockedPlace: '先过前一关', rollDone: '十二张，拍完了。', saveRoll: '保存这一卷', rollDoneSub: '湖还是什么都没记住。你记住了。', stars: '星', continueWeek: (d) => `接着上次，${d}`,
    newKind: '第一次见到', newRecord: '最高分', newCamera: (n) => `新相机：${n}`, skip: '跳过', linkRule: '同色、同款的东西会连线。每条线，倍率 +1。',
  },
  cameras: { simple: ['傻瓜相机', '4 张胶片，60 秒。什么都不挑。', ''], instant: ['拍立得', '只有 3 张胶片，但被拍过的东西每次 +7 分。', '撑到周四解锁'], slr: ['单反', '5 张胶片，白天只有 48 秒，自带一片滤镜。', '过完一整周解锁'], roll: ['一次性相机', `一卷 ${C.roll.roll} 张，要用一整周。每天拍几张随你。`, '回够 10 封信解锁'], pinhole: ['针孔相机', `只有 ${C.pinhole.films} 张胶片，但白天有 ${C.pinhole.secs} 秒，总分 ×${C.pinhole.x}。`, '拍出一张 10,000 分的照片解锁'] },
  why: {
    infinity: '无限镜', flamingo: '火烈鸟', signal: '绿灯', cake: '蛋糕', tele: '长焦', still: '倒影', golden: '黄金时刻', last: '最后一张', crowd: '大合影', shadow: '影子', first: '第一眼', long: '长曝光', shaky: '手抖', tripod: '三脚架', sym: '对称', four: '四色', album: '旧相册', tidy: '断舍离', hoard: '囤积癖', both: '同时按下', pinhole: '针孔',
  },
  tut: {
    look: '看着它。', away: '现在，转过头去。', back: '再转回来。', wow: '它变了。', rule: '凡是你看不见的，都会变成别的东西。', link: '同色、同款的东西会连线。', link2: '线越多，照片越值钱。按下快门。', keep: '盯住想要的，把不要的甩出画面。', go: '太阳下山前，拍够分数。',
  },
  tips: {
    whale: '等鲸鱼跳起来再拍。', limbo: '半个身子在画面里的东西不算数，但也不会忘。', memo: '拍过的东西会记得更牢：每拍一次，它永远 +3 分。', enough: '够了就收工。剩下的阳光可以在暗房花掉。', forecast: '日历上有这周的天气，提前准备。', swing: '来回小幅转头，只换掉边上的东西。',
  },
  caption: {
    many: (n, k, m) => `${'零一二三四五六七八九十'[n] || n}${m}${k}`, color: (c) => `${c}色的一天`, air: (k) => `${k}跳起来的时候`, cat: '猫又入镜了', ghost: '你看见它了吗', shadow: '有人站在后面', hatch: '它出生的那天', two: (a, b) => `${a}和${b}`, three: (a, b, c) => `${a}、${b}，还有${c}`, one: (a) => `只有${a}`, none: '空空的湖', links: '所有东西都认识', eclipse: (a) => `日食，和${a}`, rain: (a) => `雨里的${a}`, both: '我们同时按下了快门', other: '有人也在拍我',
  },
  // letters: what is asked for, in somebody's own words, and the same thing in as few words as fit on a note
  letters: {
    card: { say: [(t) => `我把${t}忘在湖上了。帮我看看它还在不在。`, (t) => `昨晚梦见${t}。能让我再看一眼吗？`, (t) => `他们说从来没有过${t}。帮我证明一下。`], tag: (t) => t },
    pair: { say: [(a, b) => `${a}和${b}吵架了。帮它们合张影吧。`, (a, b) => `想看${a}和${b}待在同一张照片里。就一次。`], tag: (a, b) => `${a}和${b}` },
    trio: { say: [(k, m) => `三${m}${k}，站在一起。我赌你拍不到。`, (k, m) => `我数过，是三${m}${k}。可是没人信。`], tag: (k, m) => `三${m}${k}` },
    color: { say: [(c) => `家里的墙上就缺${c}色。拍一张有四样${c}东西的吧。`], tag: (c) => `四样${c}的` },
    four: { say: [() => '红的、黄的、蓝的、白的，一张照片里都要有。'], tag: () => '四种颜色' },
    ends: { say: [() => '照片的最左边和最右边，要站着一样的东西。'], tag: () => '两头一样' },
    without: { say: [(c) => `最近看见${c}色就难过。寄一张没有${c}色的给我。`], tag: (c) => `没有${c}色` },
    air: { say: [() => '听说湖里的鲸鱼会飞。我不信。'], tag: () => '飞起来的鲸鱼' },
    dusk: { say: [(n) => `等太阳快下山的时候再拍。我喜欢那会儿的光。`], tag: (n) => `最后 ${n} 秒拍` },
    big: { say: [(n) => `一张就要有 ${n} 分。我打算挂起来。`], tag: (n) => `一张 ${n} 分` },
    alive: { say: [() => '拍一张有三只活物的。椅子我看腻了。'], tag: () => '三只活物' },
  },
};

const en = {
  title: EN_TITLE,
  tagline: 'Grandma is starting to forget. The lake still remembers.',
  colors: { red: 'red', yellow: 'yellow', blue: 'blue', white: 'white', black: 'black', kind: 'same kind', web: 'spider silk', gray: 'black and white' },
  kinds: {
    chair: ['chair', 'chairs', 'Nobody has ever sat in it.'],
    lamp: ['lamp', 'lamps', 'Turns itself on when it gets dark.'],
    door: ['door', 'doors', 'Open. There is nothing behind it.'],
    tub: ['bathtub', 'bathtubs', 'The water is still warm.'],
    cactus: ['cactus', 'cacti', 'Doing fine in the water, somehow.'],
    phone: ['telephone', 'telephones', 'It keeps ringing. Nobody picks up.'],
    whale: ['whale', 'whales', `Jumps every few seconds. Caught in the air it is worth ×${K.whale.x}.`],
    cat: ['cat', 'cats', `Doesn’t leave when you turn. It follows you. +${GROW + K.cat.grow} points every time you photograph it.`],
    elephant: ['elephant', 'elephants', `Never forgets. Still there when you look back, and +${K.elephant.joy} points happier.`],
    rabbit: ['rabbit', 'rabbits', 'Every time you look back, there is one more.'],
    goldfish: ['goldfish', 'goldfish', `Watch it for ${K.goldfish.secs} seconds and it forgets who it is, and becomes its neighbour.`],
    egg: ['egg', 'eggs', `Keep watching. After ${K.egg.secs} seconds it hatches into a dinosaur (${K.dino.pts} points).`],
    ghost: ['ghost', 'ghosts', 'Worth a lot, but don’t look straight at it. Keep it near the edge.'],
    candle: ['candle', 'candles', `Brighter the longer you watch: +${K.candle.rate} points a second.`],
    snowman: ['snowman', 'snowmen', `Melts while you watch: −${K.snowman.rate} points a second.`],
    owl: ['owl', 'owls', 'While it is in view, you see wider.'],
    clock: ['alarm clock', 'alarm clocks', 'While it is in view, the sun moves at half speed.'],
    fridge: ['fridge', 'fridges', `Keeps both neighbours fresh: they stay when you turn away, and are worth ×${K.fridge.x}.`],
    flamingo: ['flamingo', 'flamingos', `At the very edge of the picture: multiplier +${K.flamingo.add}.`],
    mirror: ['mirror', 'mirrors', 'Becomes whatever stands opposite it in the picture.'],
    streetlamp: ['street lamp', 'street lamps', 'The thing to its right scores twice.'],
    hand: ['big hand', 'big hands', `Whatever it points at is worth ×${K.hand.x}. It changes its mind.`],
    blackhole: ['black hole', 'black holes', `Swallows both neighbours and takes ${K.blackhole.x}× their points.`],
    spider: ['spider', 'spiders', 'Ties a line between every two neighbours in the picture.'],
    chameleon: ['chameleon', 'chameleons', 'Matches every colour.'],
    octopus: ['octopus', 'octopuses', 'Matches every kind of thing.'],
    moon: ['moon', 'moons', `Worth more as the sun sinks, up to ${K.moon.late}.`],
    signal: ['traffic light', 'traffic lights', `Shoot on green: multiplier +${K.signal.add}.`],
    cake: ['cake', 'cakes', `On your last frame of the day: multiplier +${K.cake.add}.`],
    hourglass: ['hourglass', 'hourglasses', `Photograph it and the sun goes back ${K.hourglass.secs} seconds.`],
    vending: ['vending machine', 'vending machines', `Photograph it for +${K.vending.light} daylight.`],
    gift: ['present', 'presents', 'Photograph it for one more frame today.'],
    ufo: ['UFO', 'UFOs', 'When photographed, takes the thing on its right out of this world for good.'],
    copier: ['photocopier', 'photocopiers', 'When photographed, prints another of the thing on its left, for good.'],
    dino: ['dinosaur', 'dinosaurs', 'Just hatched. Hasn’t heard about the extinction.'],
    eye: ['eye', 'eyes', 'While you look at it, the sun drops fast.'],
    shadow: ['shadow', 'shadows', 'With this in the picture, the total is halved.'],
    photographer: ['someone else', 'others', `Taking a picture of you. Press the shutter when they do: total ×${K.photographer.x}.`],
  },
  gear: {
    wide: ['Wide lens', `See ${pc(G.wide.fov)}% wider. More fits in.`],
    tele: ['Long lens', `See ${pc(G.tele.fov)}% less, but the total is ×${G.tele.x}.`],
    fish: ['Fisheye', `See ${pc(G.fish.fov)}% wider, but everything is worth ${G.fish.less} less.`],
    redf: ['Red filter', 'Each red link gives +1 more.'],
    yellowf: ['Yellow filter', 'Each yellow link gives +1 more.'],
    bluef: ['Blue filter', 'Each blue link gives +1 more.'],
    whitef: ['White filter', 'Each white link gives +1 more.'],
    mono: ['Black-and-white film', `Everything counts as the same colour. Each link gives +${G.mono.k}.`],
    macro: ['Macro ring', `The thing nearest the middle is worth ×${G.macro.x}.`],
    golden: ['Golden hour', `Photos taken in the last ${G.golden.secs} seconds: total ×${G.golden.x}.`],
    first: ['First look', `The first photo each day: multiplier +${G.first.add}.`],
    last: ['Last frame', `The last frame each day: total ×${G.last.x}.`],
    long: ['Long exposure', `The longer since your last photo, the higher the multiplier, up to +${G.long.cap}.`],
    shaky: ['Shaky hands', `Shoot while whipping your head round: multiplier +${G.shaky.add}.`],
    tripod: ['Tripod', `Hold still for ${G.tripod.secs} seconds first: multiplier +${G.tripod.add}.`],
    yarn: ['Ball of yarn', 'Links between next-door neighbours count double.'],
    twins: ['Double take', `Links between things of the same kind give +${G.twins.n}.`],
    loner: ['Loner', `Things with no links at all are worth +${G.loner.pts}.`],
    crowd: ['Group shot', `With ${G.crowd.n} or more things in the picture: total ×${G.crowd.x}.`],
    sym: ['Symmetry', `When the far left and far right are linked: multiplier +${G.sym.add}.`],
    four: ['Four colours', `All four colours in the picture: multiplier +${G.four.add}.`],
    album: ['Old album', `Multiplier +1 for every ${G.album.every} photos taken this week.`],
    heart: ['Soft spot', `Photographed things grow by ${G.heart.grow} more each time.`],
    note: ['Sticky note', 'The last thing you looked at dead centre stays put when you turn away.'],
    watch: ['Pocket watch', `Days are ${G.watch.secs} seconds longer.`],
    roll: ['Spare roll', `${G.roll.films} more frame every day.`],
    tidy: ['Clear-out', `Multiplier +${G.tidy.k} for each thing fewer than ${G.tidy.base} the world remembers.`],
    hoard: ['Hoarder', `Multiplier +1 for every ${G.hoard.every} things the world remembers.`],
    still: ['Reflections', `Reflections count too: total ×${G.still.x}.`],
  },
  weather: {
    clear: ['Clear', ''],
    fog: ['Fog', 'The sides of the picture are too hazy to count.'],
    upside: ['Upside down', 'Gravity got it wrong today.'],
    blink: ['Sleepy', 'You blink every 7 seconds. A blink counts as looking away.'],
    solstice: ['Shortest day', 'The shortest day of the year.'],
    rain: ['Colour-washing rain', 'The colours have run. Same colours don’t link today.'],
    wind: ['Strong wind', 'Things get blown along.'],
    meteor: ['Falling stars', 'Whatever a star hits turns into something else.'],
    eyes: ['Being watched', 'Three eyes got into the lake. Look at one and the sun drops fast.'],
    eclipse: ['Eclipse', 'You only see colour in the middle. Two shadows got into the lake.'],
    slip: ['Slipping', 'Today they change even while you look at them.'],
  },
  holidays: { solstice: ['Shortest day', 'The shortest day of the year. Be quick.'], christmas: ['Christmas', 'It snowed on the lake.'], eve: ['New Year’s Eve', 'When this sun goes down, it’s next year.'], newyear: ['New Year’s Day', 'The first lake of the year.'], spring: ['Lunar New Year', 'There is a lot more red than usual.'], valentine: ['Valentine’s Day', 'They all came in pairs.'], fools: ['April Fools’', 'Don’t trust anything today, gravity included.'], midautumn: ['Mid-Autumn', 'All the moons came.'], halloween: ['Halloween', 'Something keeps looking at you.'] },
  days: ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  dayN: (n) => `Day ${n}`,
  diary: ['', 'The lake has everything. It just can’t keep any of it.', 'Yesterday’s chair is probably a whale by now.', 'Things you photograph seem to last a little longer.', 'Before you turn your head, be sure you can live without it.', 'Some things only exist while you look at them. Maybe you too.', 'The album gets thicker. The lake gets lighter.', 'The last day. Something is wrong with the sun.'],
  diary2: ['', 'Monday again. You slept with the camera next to your pillow.', 'Yesterday’s photos are still here. Yesterday’s lake is not.', 'You tried walking backwards to trick it. No use.', 'An elephant recognised you. It recognises everyone.', 'You stood with your eyes shut and heard a lot of things swap places.', 'The album remembers last week before you do.', 'The sun got up late, as if it would rather not.'],
  diary3: ['', 'They say there is nothing out on the lake. You brought a camera.', 'Someone asked what you were photographing. You said: that, a moment ago.', 'How long does a chair have to stand there before it is waiting?', 'You started naming things. Then you turned round.', 'If nobody is looking, is the lake still blue?', 'Somebody put one of your photos on their fridge.', 'Don’t be too sad today. What you photographed isn’t gone.'],
  diaryMore: ['The lake never said you could leave.', 'Another week. Some of the chairs know you now.', 'You’re no longer sure who is watching whom.'],
  places: {
    shore: ['The shore', 'Whatever you can’t see turns into something else.', ['A chair', 'A cat', 'The cat, up close'], ['Right in front of you. Click to take it.', 'No cat? Turn away, then turn back.', 'Walk up until the cat fills the picture.']],
    memory: ['It remembers', 'The lake only remembers your last photograph. What’s on it will wait for you.', ['Two cats', 'Two red things', 'Three cats'], ['Photograph the first one and it will wait. Then find another.', 'Photograph the red ones, then look away to change the rest.', 'Photograph just the two cats, then look away. A third will come.']],
    tricks: ['Perspective', 'Near is big and far is small. Stand in the right place and an elephant fits in a boat.', ['An elephant in the boat', 'A flamingo on the stand', 'A whale in the bath'], ['Elephant far, boat near. Stand where they line up.', 'Step back: the stand gets lower until its feet are on top.', 'Let the bath hide the lower half of a whale far away.']],
    rabbits: ['Rabbits', 'They don’t change. There’s just one more each time you look back.', ['Two rabbits', 'Six rabbits', 'The house, no rabbits'], ['Turn away, then turn back.', 'Look back a few more times.', 'Try the house from another side.']],
    sun: ['Catch the sun', 'The sun is far. The hand is near.', ['The sun in the frame', 'The sun in your palm', 'The candle, lit by the sun'], ['Go to the other side of the frame and look through it.', 'Further from the hand, so the sun fits.', 'Line the flame up with the sun, then walk closer or back.']],
    columns: ['Columns', 'Behind a column counts as out of sight.', ['A cat between two columns', 'Red, yellow, blue, left to right', 'Three exactly alike'], ['Look between two columns.', 'From another angle they stand in another order.', 'Photograph just the two that match, so the rest can change.']],
    fog: ['Fog', 'A few steps away and they’re no longer sure what they are.', ['Two street lamps', 'Nothing at all', 'An elephant and its reflection'], ['Photograph one, then find another close by.', 'Walk to the edge and look out.', 'A few steps from the elephant, so both fit.']],
    whales: ['Whales', 'Whales photographed together jump together.', ['A whale in the air', 'A whale over the house', 'Three at the same time'], ['Keep watching it for a moment.', 'Stand where the house and the whale line up, and wait.', 'Whales in one photo jump together. Get three.']],
    night: ['Night', 'Ghosts can’t stand being stared at. Use the corner of your eye.', ['A ghost', 'The moon on the roof', 'Two ghosts'], ['Don’t put it in the middle of the picture.', 'Photograph the moon, then stand where it meets the roof.', 'Once photographed it stays. Now find another.']],
    upside: ['Upside down', 'Today the reflections are the right way up.', ['A flamingo and its reflection', 'A chair, the right way up', 'Two cats, the right way up'], ['Step back so both fit.', 'Only the reflection: keep the real one out of the picture.', 'Photograph two cats, then keep the real ones out.']],
    someone: ['Somebody else', 'What they look at doesn’t change either.', ['The other one out here', 'Taking your picture', 'Taking a cat’s picture'], ['They walk around out there. Listen for the shutter.', 'Stand still and wait until they turn to you.', 'Photograph a cat and wait for them to notice it.']],
    middle: ['The middle of the lake', 'Letters change too.', ['L', 'L A', 'L A K E'], ['Keep turning. The letters will come.', 'Photograph the L, then wait for an A on its right.', 'Photograph what’s in order. The rest will change.']],
  },
  ui: {
    start: 'Start the week', again: 'Another week', resume: 'Back to this week', daily: 'Today’s lake', stroll: 'Just wander', book: 'Field guide', settings: 'Settings', back: 'Back', close: 'Close', next: 'Go to sleep', tomorrow: 'Tomorrow',
    loading: 'Filling the lake…', nogl: 'This browser can’t draw the lake. Try one with WebGL2: a current Chrome, Edge, Safari or Firefox will do.',
    shutter: 'Shutter', target: 'Today', left: 's', films: 'Frames', light: 'daylight', pts: 'points', mult: 'multiplier', of: '/',
    enough: 'That’s enough for today', sunset: 'The sun is down', need: (n) => `${n} to go`, over: (n) => `${n} extra`,
    dayDone: 'Done for the day', leftover: 'Sunlight left', frames: 'Unused frames', wage: 'A day’s pay', vending: 'From the vending machine', total: 'Total',
    darkroom: 'Darkroom', offers: 'Tonight you can print', offerHint: 'Things you print join the lake. Lenses and gear are always on.', pockets: 'Pockets', deck: 'What the world remembers', look: 'Look through', wake: 'Click to open your eyes.', wakeTouch: 'Tap to open your eyes.', forget: 'Forget one', print: 'Print another', sell: 'Sell', buy: 'Buy', sold: 'Taken', reroll: 'New prints', full: 'Pockets are full. Sell something first.',
    poor: 'Not enough daylight', forecast: 'This week’s weather', nextTarget: 'Tomorrow needs', free: 'Empty pocket', forgetHint: 'Pick a thing for the world to forget, for good.', printHint: 'Pick a thing for the world to remember twice.', shots: (n) => (n ? `photographed ${n}×` : 'never photographed'),
    lose: 'The sun went down', loseSub: (n) => `Today’s photos were ${n} short.`, loseNote: 'It’s all right. The lake won’t remember either.', win: 'You remembered the week', winNote: 'Photographs never look away.', endless: 'Stay on the lake',
    stats: (a, b, c) => `You turned around ${a} time${a === '1' ? '' : 's'}, forgot ${b} thing${b === '1' ? '' : 's'} and kept ${c} photo${c === '1' ? '' : 's'}.`, answered: (n) => ` You answered ${n} letter${n > 1 ? 's' : ''}.`, best: 'Best photo', score: 'Week total', record: 'New record', bestEver: (n) => `best ${n}`, reached: (d) => `reached ${d}`,
    saveAlbum: 'Save album', savePhoto: 'Save photo', copyText: 'Copy result', copied: 'Copied', copyLink: 'Copy link', linkCopied: 'Link copied', share: 'Share', saved: 'Saved', cantSave: 'Saving isn’t possible here. Long-press or right-click the picture instead.',
    dailyTitle: (n) => `Today’s lake, no. ${n}`, dailySub: (s) => `Everyone gets the same lake today. ${s} seconds, 5 frames, one try.`, dailyGo: 'Begin', dailyDone: 'You’ve had today’s go', dailyAgain: 'Practise (doesn’t count)', dailyNext: 'Next lake in', yourBest: 'Your score',
    strollSub: 'No sunset. No score.', strollHint: 'WASD to walk, drag to look, click to shoot', startOver: 'Start this place over', skipPlace: 'Skip this place for now', time: 'Time', weather: 'Weather', photo: 'Photo',
    lookHint: 'Move the mouse to look, click to shoot', lookTouch: 'Drag to look around, tap the button to shoot', dragHint: 'Drag to look, Space to shoot', pause: 'Paused', resumeGame: 'Keep looking', quit: 'Back to title', clickToLook: 'Click the picture to keep looking',
    music: 'Music', sound: 'Sound', chatter: 'Talking sounds', talk: ['Zzt', 'Beep', 'Chirp'], guide: 'Show the way', guides: ['Always', 'When I ask'], language: 'Language', sens: 'Turning speed', gyro: 'Turn yourself to look around', motion: 'Less motion', full: 'Full screen', reset: 'Erase save', resetSure: 'Really? Tap again', on: 'On', off: 'Off',
    things: 'Things', lenses: 'Lenses and gear', unseen: 'Not seen yet', camera: 'Camera', locked: 'Locked',
    credit: 'A game by Michaelyp', viewTitle: 'Someone wants to show you a photo', viewSub: (n) => `It’s worth ${n}. Can you beat it?`, viewGo: 'Go to the lake',
    letter: 'A letter came', letterDone: 'Thank you', letterPay: 'Tucked into the reply', week: 'New week', resumeWeek: (d) => `Back to ${d}`,
    absentTitle: 'You were looking at something else just now.', absentDay: (n) => `You were gone for ${n} seconds. Everything on the lake has changed, and the sun has moved on.`, absentWalk: (n) => `You were gone for ${n} seconds. Everything that isn’t on the photograph has changed.`, absentTabs: ['While you’re not looking…', 'Something moved', 'Don’t turn around'], absentBack: 'It changed', stand: 'Stand up and turn with your body', standOn: 'Turn around. The lake is all around you.', standNo: 'This device can’t feel you turning',
    film: 'Make a video', filmMaking: 'Developing your week…', filmSave: 'Save video', filmNo: 'This browser can’t record video.', cantSaveFilm: 'Saving isn’t possible here. Play it again, then right-click or long-press the video.', filmAgain: 'Play it again',
    picture: 'Photo of the day', pictureDay: (n) => `Photo of the day, no. ${n}`, sameTitle: 'Take the same picture', sameSub: 'It’s the same lake. Wait for the same things, then find the same spot.', sameLine: 'Take the same picture', alike: (p) => `${p}% alike`, closer: 'Everything’s there. Now find the spot.', sameHelp: ['Use the scenery to find where it was taken.', 'Photograph what’s right, then look away to change the rest.', 'Move a little and watch the number.'], stillNeed: (a) => `Still missing: ${a.join(', ')}`, original: 'The original', yours: 'Yours', inRow: (n) => `${n} days in a row`, sendBack: 'Send it back', sendDay: 'Send to a friend', dare: 'Dare a friend to copy it', dareText: 'Can you take the same picture?', dareCopied: 'Link copied. Send it to a friend', makeOne: 'Make one of my own', fromStart: 'Start from place 1',
    setOut: 'Set out', placeN: (n) => `Place ${n}`, walkOn: (n, name) => `${n}. ${name}`, roll: 'All places', rollSub: 'Twelve pictures on one roll.', seven: 'Seven days', sevenSub: 'You stand still and shoot for points before the sun sets. At night, leftover sunlight buys new things in the darkroom.', wanted: 'Wanted here', openEyes: 'Click to open your eyes.',
    walkHint: 'WASD to walk, mouse to look, click to shoot', walkKeys: 'WASD to walk, Shift to run, wheel to zoom. The arrow keys look around too, and Space takes a picture.', zoomHint: 'The wheel zooms in. Whatever leaves the picture counts as unseen.', zoomTouch: 'Pinch to zoom in. Whatever leaves the picture counts as unseen.', zoomRule: 'Whatever leaves the picture counts as unseen.', walkTouch: 'Left thumb walks, right thumb looks', remember: 'The lake remembers', doorBehind: 'A door has opened behind you.', doorOpen: 'A door has opened.', edgeSay: 'Past here there’s only lake.', got: (n) => `Got it: ${n}`, placeDone: (n) => `Place ${n}, all done`, nextPlace: (n) => `Next: ${n}`, againPlace: 'Shoot it again', savePics: 'Save photos', sharePlace: 'Send to a friend', placeLink: 'Link copied. It opens this place',
    badge: ['All of them', (n) => `${n} photos or fewer`, (m) => `Under ${m} minutes`], used: (n, t) => `${n} photo${n === 1 ? '' : 's'}, ${t}`, lookAwayFirst: 'Look away, then look back.', lastPhoto: 'The lake only remembers this one.', letGo: 'To let go of them, photograph something else.', allStay: 'Everything on the photo stays, wanted or not.', lockedPlace: 'Finish the one before first', rollDone: 'That’s the whole roll.', saveRoll: 'Save the roll', rollDoneSub: 'The lake still doesn’t remember a thing. You do.', stars: 'stars', continueWeek: (d) => `Go on from ${d}`,
    newKind: 'First sighting', newRecord: 'Top score', newCamera: (n) => `New camera: ${n}`, skip: 'Skip', linkRule: 'Things that share a colour or a kind get linked. Each link: multiplier +1.',
  },
  cameras: { simple: ['Point-and-shoot', '4 frames, 60 seconds. Not fussy.', ''], instant: ['Instant camera', 'Only 3 frames, but photographed things grow by 7.', 'Reach Thursday to unlock'], slr: ['SLR', '5 frames, 48-second days, comes with a filter.', 'Finish a week to unlock'], roll: ['Disposable', `One roll of ${C.roll.roll} for the whole week. Use as many a day as you like.`, 'Answer 10 letters to unlock'], pinhole: ['Pinhole', `Only ${C.pinhole.films} frames, but ${C.pinhole.secs}-second days and every total ×${C.pinhole.x}.`, 'Take a photo worth 10,000 to unlock'] },
  why: {
    infinity: 'Infinity mirror', flamingo: 'Flamingo', signal: 'Green light', cake: 'Cake', tele: 'Long lens', still: 'Reflections', golden: 'Golden hour', last: 'Last frame', crowd: 'Group shot', shadow: 'Shadow', first: 'First look', long: 'Long exposure', shaky: 'Shaky hands', tripod: 'Tripod', sym: 'Symmetry', four: 'Four colours', album: 'Old album', tidy: 'Clear-out', hoard: 'Hoarder', both: 'At the same moment', pinhole: 'Pinhole',
  },
  tut: {
    look: 'Look at it.', away: 'Now look away.', back: 'And look back.', wow: 'It changed.', rule: 'Everything you look away from turns into something else.', link: 'Things that share a colour or a kind get linked.', link2: 'More links, better photo. Press the shutter.', keep: 'Hold on to what you want. Swing the rest out of view.', go: 'Get enough points before sunset.',
  },
  tips: {
    whale: 'Wait for the whale to jump.', limbo: 'Things half out of the picture don’t count, but they aren’t forgotten either.', memo: 'Photographed things are remembered better: +3 points each time, for good.', enough: 'Stop when you have enough. Leftover sunlight is money in the darkroom.', forecast: 'The calendar shows this week’s weather. Plan for it.', swing: 'Swing a little left and right to change only the edges.',
  },
  caption: {
    many: (n, k) => `${['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] || n} ${k}`, color: (c) => `A ${c} sort of day`, air: (k) => `When the ${k} jumped`, cat: 'The cat got in again', ghost: 'Did you see it?', shadow: 'Someone at the back', hatch: 'The day it was born', two: (a, b) => `The ${a} and the ${b}`, three: (a, b, c) => `A ${a}, a ${b} and a ${c}`, one: (a) => `Just a ${a}`, none: 'Empty lake', links: 'Everybody knows everybody', eclipse: (a) => `Eclipse with ${a}`, rain: (a) => `${a[0].toUpperCase()}${a.slice(1)} in the rain`, both: 'We pressed it at the same moment', other: 'Somebody was taking mine',
  },
  letters: {
    card: { say: [(t) => `I left a ${t} out on the lake. Is it still there?`, (t) => `I dreamt about a ${t} last night. Could I see it once more?`, (t) => `They tell me there never was a ${t}. Prove them wrong.`], tag: (t) => t },
    pair: { say: [(a, b) => `The ${a} and the ${b} aren’t speaking. Get them into one picture.`, (a, b) => `The ${a} and the ${b}, in the same photo. Just once.`], tag: (a, b) => `${a} + ${b}` },
    trio: { say: [(k) => `Three ${k} in one picture. I bet you can’t.`, (k) => `I counted three ${k}. Nobody believes me.`], tag: (k) => `three ${k}` },
    color: { say: [(c) => `The only colour missing from my wall is ${c}. Four ${c} things, please.`], tag: (c) => `four ${c} things` },
    four: { say: [() => 'Something red, something yellow, something blue, something white. All in one.'], tag: () => 'all four colours' },
    ends: { say: [() => 'I’d like the same thing at the far left and the far right.'], tag: () => 'same at both ends' },
    without: { say: [(c) => `I can’t look at anything ${c} this week. Send me a picture without it.`], tag: (c) => `nothing ${c}` },
    air: { say: [() => 'They say the whale can fly. I don’t believe it.'], tag: () => 'a flying whale' },
    dusk: { say: [() => 'Wait until the sun is nearly down. I like that light.'], tag: (n) => `in the last ${n} seconds` },
    big: { say: [(n) => `One picture worth ${n}. It’s going on the wall.`], tag: (n) => `${n} in one photo` },
    alive: { say: [() => 'Three living creatures in one picture. I’m tired of chairs.'], tag: () => 'three living things' },
  },
};

const ALL = { zh, en };
export const T = () => ALL[lang.id];
export const kindName = (k) => T().kinds[k]?.[0] ?? k;
export const kindRule = (k) => T().kinds[k]?.[2] ?? '';
export const gearName = (g) => T().gear[g][0];
export const gearRule = (g) => T().gear[g][1];
export const thingName = (kind, color) => {
  const t = T();
  if (kind === 'chameleon' || kind === 'photographer' || color === 'black') return kindName(kind);
  return lang.id === 'zh' ? `${t.colors[color]}${kindName(kind)}` : `${t.colors[color]} ${kindName(kind)}`;
};
export const num = (n) => Math.round(n).toLocaleString('en-US');
export const multText = (x) => (Math.abs(x - Math.round(x)) < 0.05 ? num(x) : x.toFixed(1));

/** a small title for a photograph, from what is in it */
export function caption(list, result, weather = 'clear') {
  const t = T(), c = t.caption, zhl = lang.id === 'zh';
  if (!list.length) return c.none;
  const nm = (x) => kindName(x.kind), count = {};
  for (const x of list) count[x.kind] = (count[x.kind] || 0) + 1;
  const top = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
  const air = list.find((x) => x.kind === 'whale' && x.air), other = list.find((x) => x.kind === 'photographer');
  if (other) return other.flash ? c.both : c.other;
  if (top[1] >= 3) return c.many(top[1], zhl ? kindName(top[0]) : t.kinds[top[0]][1], t.kinds[top[0]][1]);
  if (air) return c.air(nm(air));
  if (list.some((x) => x.kind === 'shadow')) return c.shadow;
  if (list.some((x) => x.kind === 'dino')) return c.hatch;
  if (list.length >= 4 && list.every((x) => x.color === list[0].color) && t.colors[list[0].color]) return c.color(t.colors[list[0].color]);
  if (result && result.lines >= 16) return c.links;
  if (weather === 'eclipse') return c.eclipse(nm(list[Math.floor(list.length / 2)]));
  if (weather === 'rain') return c.rain(nm(list[Math.floor(list.length / 2)]));
  if (list.some((x) => x.kind === 'ghost')) return c.ghost;
  if (list.some((x) => x.kind === 'cat') && list.length > 3 && (list.length + result.total) % 3 === 0) return c.cat;
  const u = [...new Set(list.map((x) => x.kind))];
  const order = u.sort((a, b) => (K[b].tier - K[a].tier) || a.localeCompare(b)).map(kindName);
  if (order.length === 1) return top[1] > 1 ? c.many(top[1], zhl ? order[0] : t.kinds[top[0]][1], t.kinds[top[0]][1]) : c.one(order[0]);
  if (order.length === 2 || (list.length + result.total) % 2) return c.two(order[0], order[1]);
  return c.three(order[0], order[1], order[2]);
}

/** a letter as text: what it says, the short version for the note, and what to draw next to it */
export function letter(q) {
  const t = T(), L = t.letters[q.id], zhl = lang.id === 'zh', c = q.color && t.colors[q.color];
  const args = { card: () => [thingName(q.kind, q.color)], pair: () => q.kinds.map(kindName), trio: () => (zhl ? [kindName(q.kind), t.kinds[q.kind][1]] : [t.kinds[q.kind][1]]), color: () => [c], without: () => [c], dusk: () => [q.secs], big: () => [num(q.pts)] }[q.id]?.() || [];
  const draw = { card: [[q.kind, q.color]], pair: q.kinds?.map((k, i) => [k, q.hues?.[i] || 'blue']), trio: [[q.kind, q.hues?.[0] || 'blue']], air: [['whale', 'blue']] }[q.id] || [];
  const dots = { color: Array(4).fill(q.color), four: ['red', 'yellow', 'blue', 'white'], without: [q.color] }[q.id] || [];
  return { say: L.say[q.voice % L.say.length](...args), tag: L.tag(...args), draw, dots, none: q.id === 'without' };
}
