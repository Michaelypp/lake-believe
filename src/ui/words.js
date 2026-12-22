// The sayings in words. bits: the pieces of the saying and what makes each of them light up (core/sayings.js, lit);
// said: a word about it once the photograph is taken; how: a plain hint for those who are stuck.
import { lang } from './i18n.js';

const zh = {
  name: '拍成语', sub: '给你几个字，用一张照片拍出来。', count: (n, m) => `拍到 ${n} / ${m}`, start: '从头开始', goOn: '接着拍', next: '下一个', done: '都拍到了',
  send: '发给朋友猜', sent: '已复制，发给朋友吧。', text: '我拍了一个成语，猜猜是哪个？', what: '这是哪个成语？', board: '看全部', keep: '保存照片', again: '重拍', hint: '给个提示', close: '还差一点。', other: '拍的是个成语。字亮了，就说明拍到了。', rule: '看不见的会变，拍下来的留得住。',
  right: '猜对了！', wrong: '不是这个，再想想。', yours: '我也拍一个，让 TA 猜', give: '告诉我吧', it: '是这个：', from: '有人拍了一个成语',
  feast: [[['画', 'frame'], ['饼', 'cake'], ['充', 'done'], ['饥', 'done']], '看看就好，吃不着的。', '从画框里看过去，让远处的蛋糕正好在框里。'],
  root: [[['本', 'it'], ['末', 'it'], ['倒', 'over'], ['置', 'over']], '根朝天，梢朝下。一切正常。', '只拍那棵树的倒影：走近，低头。'],
  apple: [[['面', 'face'], ['红', 'apple'], ['耳', 'done'], ['赤', 'done']], '谁夸他了？', '先拍下红苹果，再站到它挡住他脸的地方。'],
  well: [[['井', 'well'], ['底', 'done'], ['之', 'done'], ['蛙', 'frog']], '它说，天就这么大。', '让远处的青蛙坐进近处的井里。'],
  candle: [[['蜡', 'candle'], ['烛', 'candle'], ['两', 'ends'], ['头', 'ends'], ['烧', 'done']], '亮是亮，撑不到天亮。', '往后退，让蜡烛和水里那支都完整。'],
  boat: [[['同', 'one'], ['舟', 'boat'], ['共', 'two'], ['济', 'done']], '谁也不认识谁，先划过去再说。', '让远处的两样东西，看起来都坐在船里。'],
  dragon: [[['望', 'watch'], ['子', 'egg'], ['成', 'dragon'], ['龙', 'dragon']], '成是成了，就是不听话。', '找到那颗蛋，一直看着它，别移开。'],
  nobody: [[['目', 'eye'], ['中', 'done'], ['无', 'none'], ['人', 'none']], '这么大一只眼睛，谁都没看见。', '拍那只大眼睛，画面里一个人也不能有。'],
  stairs: [[['一', 'stairs'], ['步', 'stairs'], ['登', 'done'], ['天', 'moon']], '数了一下，其实是八步。', '让远处的月亮停在最上面那一级。'],
  crowd: [[['鹤', 'bird'], ['立', 'tall'], ['鸡', 'crowd'], ['群', 'crowd']], '其实是只火烈鸟。鸡没看出来。', '往后退。离得越远，它就越比鸡高。左右都要有鸡。'],
  shade: [[['一', 'hand'], ['手', 'hand'], ['遮', 'done'], ['天', 'sun']], '手一放下，天还在。', '先拍下那只手，再走到它的影子里，让拳头挡住太阳。'],
  paper: [[['纸', 'paper'], ['上', 'paper'], ['谈', 'done'], ['兵', 'it']], '离开这张纸，他就什么都不会了。', '先给士兵拍一张，看看他脚下多了什么，再拍一张。'],
  eyes: [[['大', 'big'], ['眼', 'big'], ['瞪', 'done'], ['小', 'small'], ['眼', 'small']], '谁先眨眼谁输。', '两只眼睛，一只在近处，一只在远处。'],
  trio: [[['对', 'twin'], ['影', 'twin'], ['成', 'done'], ['三', 'moon'], ['人', 'who']], '李白也是这么数的。', '人、水里的人、天上的月亮，三个都要完整。'],
  stump: [[['守', 'wait'], ['株', 'tree'], ['待', 'still'], ['兔', 'hare']], '撞得真准。明天还来吗？', '看着那棵树，站住，什么都别做。'],
  bottle: [[['守', 'done'], ['口', 'mouth'], ['如', 'done'], ['瓶', 'flask']], '问什么都不说。里面是热水。', '先拍下热水瓶，再站到它挡住他脸的地方。'],
  dance: [[['闻', 'done'], ['鸡', 'below'], ['起', 'jump'], ['舞', 'jump']], '天还没亮，跳什么跳。', '鲸鱼会跳。站到母鸡在前、鲸鱼在后的地方，等它跳起来。'],
  ghost: [[['活', 'done'], ['见', 'near'], ['鬼', 'ghost']], '它比你还怕。', '它怕被盯着看。让它待在画面边上，走近了再拍。'],
  over: [[['月', 'moon'], ['下', 'done'], ['老', 'man'], ['人', 'man']], '他问你有对象了没有。', '让月亮停在他头顶上。'],
  sunmoon: [[['日', 'sun'], ['月', 'moon'], ['同', 'even'], ['辉', 'done']], '说好了换班，谁也没走。', '太阳和月亮在同一张里，看着差不多大。月亮小了就走近一点。'],
  blind: [[['一', 'leaf'], ['叶', 'leaf'], ['障', 'done'], ['目', 'eye']], '后面那么大一个湖，它说没看见。', '先拍下叶子，再站到它挡住眼珠的地方。'],
  equal: [[['平', 'big'], ['起', 'close'], ['平', 'small'], ['坐', 'done']], '猫觉得本来就该这样。', '大象远一点，猫近一点，直到它们一样高。'],
  stare: [[['目', 'a'], ['不', 'b'], ['转', 'c'], ['睛', 'd']], '它先眨的。', '让那只眼睛一直待在画面中间，它走到哪儿你看到哪儿。'],
  hook: [[['水', 'water'], ['中', 'water'], ['捞', 'done'], ['月', 'moon']], '捞了一晚上，月亮还在天上。', '让水里的月亮落在鱼钩上。'],
};

const en = {
  name: 'Say it in pictures', sub: 'You get a saying. Make it come true in one photograph.', count: (n, m) => `${n} of ${m}`, start: 'Start', goOn: 'Go on', next: 'Next', done: 'That’s all of them',
  send: 'Let a friend guess', sent: 'Copied. Send it to somebody.', text: 'I took a picture of a saying. Which one is it?', what: 'Which saying is this?', board: 'All sayings', keep: 'Save picture', again: 'Take it again', hint: 'Give me a hint', close: 'Nearly.', other: 'The words light up when they are in the picture.', rule: 'What you can’t see changes. What you photograph stays.',
  right: 'That’s it!', wrong: 'Not that one. Try again.', yours: 'My turn: take one for them', give: 'I give up', it: 'It was', from: 'Somebody took a picture of a saying',
  feast: [[['A feast', 'cake'], ['for the eyes', 'done']], 'Looks delicious. It’s a painting.', 'Look through the picture frame and get the far cake inside it.'],
  root: [[['Turn over', 'over'], ['a new leaf', 'it']], 'Done. Now what about everything else?', 'Only the leaf’s reflection. Walk up to it and look down.'],
  apple: [[['The apple', 'apple'], ['of his', 'face'], ['eye', 'done']], 'He can’t see anything else.', 'Photograph an apple so that it stays. Then stand where it covers his face.'],
  pond: [[['A big fish', 'whale'], ['in a', 'done'], ['small pond', 'pond']], 'Technically a mammal.', 'Get the far whale to sit inside the little round pond.'],
  candle: [[['Burning', 'done'], ['the candle', 'candle'], ['at both ends', 'ends']], 'Should be fine until about Thursday.', 'Step back until the candle and the one in the water are both complete.'],
  boat: [[['All in', 'one'], ['the same', 'two'], ['boat', 'boat']], 'Nobody remembers who has the oars.', 'Make two far things look as if they were sitting in the boat.'],
  dragon: [[['Don’t count', 'watch'], ['your chickens', 'egg'], ['before they hatch', 'dragon']], 'Good call. That’s not a chicken.', 'Find an egg and keep looking at it.'],
  nobody: [[['In the', 'done'], ['public', 'public'], ['eye', 'eye']], 'Everybody act normal.', 'The big eye, and at least two people in the same picture.'],
  stairs: [[['Stairway', 'stairs'], ['to', 'done'], ['heaven', 'moon']], 'Eight steps. We counted.', 'Get the far moon to rest on the top step.'],
  crowd: [[['Stand', 'bird'], ['out', 'tall'], ['from the crowd', 'crowd']], 'Being pink helps.', 'Step back: the further away you are, the taller it gets. Hens on both sides.'],
  shade: [[['Throwing', 'hand'], ['shade', 'done']], 'The sun took it personally.', 'Photograph the hand, then walk into its shadow, until the fist covers the sun.'],
  paper: [[['Looks good', 'it'], ['on paper', 'paper']], 'In real life it turned into something else.', 'Take a picture of something. See what it stands on now? Take another.'],
  eyes: [[['See', 'one'], ['eye to eye', 'two']], 'They still can’t agree on lunch.', 'Two eyes in one picture, both the same size.'],
  trio: [[['Two’s company,', 'twin'], ['three’s a crowd', 'moon']], 'The moon can stay.', 'Somebody, their reflection, and the moon. All three complete.'],
  stump: [[['Good things', 'hare'], ['come to those', 'still'], ['who wait', 'wait']], 'It ran straight into the tree. You did nothing. Well done.', 'Look at the tree, stand still, and do nothing at all.'],
  bottle: [[['Bottling', 'flask'], ['it', 'mouth'], ['up', 'done']], 'He’s fine. He says he’s fine.', 'Photograph the flask so that it stays. Then stand where it covers his face.'],
  dance: [[['Having a', 'done'], ['whale', 'jump'], ['of a time', 'below']], 'It’s been at it since six.', 'Whales jump. Stand so that the clock is in front of one, and wait.'],
  ghost: [[['Like you’ve', 'done'], ['seen', 'near'], ['a ghost', 'ghost']], 'It’s more scared of you.', 'It can’t bear being stared at. Keep it at the edge of the picture and get close.'],
  over: [[['Moon', 'moon'], ['struck', 'done']], 'He never saw it coming.', 'Get the moon to rest on top of his head.'],
  cow: [[['Over', 'jump'], ['the moon', 'moon']], 'The cow was busy.', 'Whales jump. Stand so that the moon is in front of one, and wait.'],
  sunmoon: [[['Like', 'done'], ['night', 'moon'], ['and day', 'sun']], 'Nobody told the moon its shift was over.', 'Sun and moon in one picture, about the same size. Moon too small? Walk up to it.'],
  blind: [[['Turn', 'leaf'], ['a blind', 'done'], ['eye', 'eye']], 'Whatever you’re doing, it didn’t see it.', 'Photograph the leaf so that it stays. Then stand where it covers the pupil.'],
  equal: [[['On an', 'big'], ['equal', 'close'], ['footing', 'small']], 'The cat assumed so all along.', 'The elephant further away, the cat closer, until they are the same height.'],
  stare: [[['Don’t take', 'a'], ['your eyes', 'b'], ['off', 'c'], ['it', 'd']], 'It blinked first.', 'Keep that eye in the middle of the picture, wherever it goes.'],
};

export const WORDS = { zh, en };
export const wordsNow = () => WORDS[lang.id === 'zh' ? 'zh' : 'en'];
/** the saying in one piece */
export const phrase = (id, l = lang.id) => WORDS[l][id][0].map((b) => b[0]).join(l === 'zh' ? '' : id === 'over' ? '' : ' ');
/** what it is made of when somebody has to put it together: characters, or words */
export const tiles = (id, l = lang.id) => (l === 'zh' ? [...phrase(id, l)] : phrase(id, l).split(' '));
