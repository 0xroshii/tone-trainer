// t = the tone you hear on each syllable (0 is light). "." joins the syllables of one word.
const w = (hz, py, t, en) => ({ id: hz, hz, py, t: String(t).split('').map(Number), en });
const PAIRS = [
 { a: w('加','jiā',1,'plus'), b: w('减','jiǎn',3,'minus'), tip: 'Plus stays high. Minus drops low and ends on an n.' },
 { a: w('四','sì',4,'four'), b: w('十','shí',2,'ten'), tip: 'Four falls. Ten rises.' },
 { a: w('六','liù',4,'six'), b: w('九','jiǔ',3,'nine'), tip: 'Six falls fast. Nine sits low.' },
 { a: w('杯','bēi',1,'cup'), b: w('百','bǎi',3,'hundred'), tip: 'Cup stays high, like “bay”. Hundred is low, like “bye”.' },
 { a: w('四','sì',4,'four'), b: w('七','qī',1,'seven'), tip: 'Four falls. Seven stays high.' },
 { a: w('六','liù',4,'six'), b: w('两','liǎng',3,'two (of something)'), tip: 'Six falls fast. Two is low and ends on ng.' },
 { a: w('买','mǎi',3,'buy'), b: w('卖','mài',4,'sell'), tip: 'Same letters. Buy sits low, sell falls.' },
 { a: w('水','shuǐ',3,'water'), b: w('睡','shuì',4,'sleep'), tip: 'Same letters. Water sits low, sleep falls.' },
 { a: w('哪儿','nǎr',3,'where'), b: w('那儿','nàr',4,'there'), tip: 'Same letters. The question sits low, the answer falls.' }
];
const ONE = [
 w('七','qī',1,'seven'),w('八','bā',1,'eight'),w('三','sān',1,'three'),w('喝','hē',1,'drink'),w('吃','chī',1,'eat'),w('车','chē',1,'car'),w('猫','māo',1,'cat'),w('书','shū',1,'book'),
 w('十','shí',2,'ten'),w('茶','chá',2,'tea'),w('钱','qián',2,'money'),w('人','rén',2,'person'),w('忙','máng',2,'busy'),w('零','líng',2,'zero'),w('来','lái',2,'come'),w('读','dú',2,'read'),
 w('九','jiǔ',3,'nine'),w('水','shuǐ',3,'water'),w('狗','gǒu',3,'dog'),w('买','mǎi',3,'buy'),w('我','wǒ',3,'I, me'),w('你','nǐ',3,'you'),w('冷','lěng',3,'cold'),w('五','wǔ',3,'five'),
 w('四','sì',4,'four'),w('六','liù',4,'six'),w('去','qù',4,'go'),w('大','dà',4,'big'),w('菜','cài',4,'dish'),w('热','rè',4,'hot'),w('坐','zuò',4,'sit'),w('贵','guì',4,'expensive')
];
// Third + third is left out: the first one changes to a rising tone when spoken.
const TWO = [
 w('今天','jīn.tiān',11,'today'),w('飞机','fēi.jī',11,'airplane'),w('中国','zhōng.guó',12,'China'),w('医院','yī.yuàn',14,'hospital'),w('高兴','gāo.xìng',14,'happy'),w('妈妈','mā.ma',10,'mom'),w('杯子','bēi.zi',10,'cup'),
 w('明天','míng.tiān',21,'tomorrow'),w('学习','xué.xí',22,'study'),w('苹果','píng.guǒ',23,'apple'),w('牛奶','niú.nǎi',23,'milk'),w('学校','xué.xiào',24,'school'),w('朋友','péng.you',20,'friend'),
 w('老师','lǎo.shī',31,'teacher'),w('好吃','hǎo.chī',31,'tasty'),w('女儿','nǚ.ér',32,'daughter'),w('米饭','mǐ.fàn',34,'cooked rice'),w('喜欢','xǐ.huan',30,'like'),w('你们','nǐ.men',30,'you all'),
 w('大家','dà.jiā',41,'everyone'),w('上学','shàng.xué',42,'go to school'),w('下午','xià.wǔ',43,'afternoon'),w('汉语','hàn.yǔ',43,'Chinese language'),w('再见','zài.jiàn',44,'goodbye'),w('现在','xiàn.zài',44,'now'),w('谢谢','xiè.xie',40,'thank you')
];
if (typeof module !== 'undefined') module.exports = { PAIRS, ONE, TWO };
