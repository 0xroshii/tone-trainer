// t = the tone you hear on each syllable (0 is light). "." joins the syllables of one word, a space separates words.
// b = the written tones, only when they differ from what you hear (third tone before third tone, 一, 不).
const w = (hz, py, t, en, b) => ({ id: hz, hz, py, t: String(t).split('').map(Number), en, ...(b ? { b: String(b).split('').map(Number) } : {}) });
// hot: an active trap in Roshi's mistakes list, so it starts heavier.
const PAIRS = [
 { hot: 1, a: w('加','jiā',1,'plus'), b: w('减','jiǎn',3,'minus'), tip: 'Plus stays high. Minus drops low and ends on an n.' },
 { hot: 1, a: w('四','sì',4,'four'), b: w('十','shí',2,'ten'), tip: 'Four falls. Ten rises, with a curled sh.' },
 { hot: 1, a: w('六','liù',4,'six'), b: w('九','jiǔ',3,'nine'), tip: 'Six falls fast. Nine sits low.' },
 { hot: 1, a: w('杯','bēi',1,'cup'), b: w('百','bǎi',3,'hundred'), tip: 'Cup stays high, like “bay”. Hundred is low, like “bye”.' },
 { a: w('四','sì',4,'four'), b: w('七','qī',1,'seven'), tip: 'Four falls. Seven stays high.' },
 { hot: 1, a: w('六','liù',4,'six'), b: w('两','liǎng',3,'two (of something)'), tip: 'Six falls fast. Two is low and ends on ng.' },
 { a: w('买','mǎi',3,'buy'), b: w('卖','mài',4,'sell'), tip: 'Same letters. Buy sits low, sell falls.' },
 { a: w('水','shuǐ',3,'water'), b: w('睡','shuì',4,'sleep'), tip: 'Same letters. Water sits low, sleep falls.' },
 { a: w('哪儿','nǎr',3,'where'), b: w('那儿','nàr',4,'there'), tip: 'Same letters. The question sits low, the answer falls.' },
 { hot: 1, a: w('很可爱','hěn kě.ài',234,'(very) cute',334), b: w('很多猫','hěn duō māo',311,'many cats'), tip: 'Cute has no duō: hén kě’ài. Many cats is hěn duō māo.' },
 { hot: 1, a: w('这只猫','zhè zhī māo',411,'this cat'), b: w('那只猫','nà zhī māo',411,'that cat'), tip: 'Same tones. This starts with zh, that starts with n. Zhī stays high in both.' },
 { hot: 1, a: w('汽水','qì.shuǐ',43,'soda'), b: w('气泡水','qì.pào shuǐ',443,'sparkling water'), tip: 'Soda is two syllables. Sparkling water adds pào: “bubble”.' },
 { a: w('气泡水','qì.pào shuǐ',443,'sparkling water'), b: w('苏打水','sū.dá shuǐ',123,'soda water'), tip: 'Sparkling water falls, falls. Soda water starts high, then rises.' },
 { hot: 1, a: w('炒股','chǎo.gǔ',23,'trade stocks',33), b: w('日内交易','rì.nèi jiāo.yì',4414,'day trading'), tip: 'Chǎo gǔ is two low tones, so the first one rises. Rì nèi jiāo yì: fall, fall, high, fall. No L in yì.' },
 { a: w('一点儿','yì.diǎnr',43,'a little',13), b: w('有点儿','yǒu.diǎnr',23,'a bit (too)',33), tip: 'Yì diǎnr is a little of something. Yǒu diǎnr is “a bit too”, and yǒu rises before diǎnr.' },
 { a: w('知道','zhī.dao',10,'know'), b: w('迟到','chí.dào',24,'be late'), tip: 'Know: zh, high, then light. Late: ch, rising, then a full fall.' },
 { a: w('零','líng',2,'zero'), b: w('两','liǎng',3,'two (of something)'), tip: 'Zero rises and ends on ng. Two dips and has an a in the middle.' },
 { a: w('二','èr',4,'two (counting)'), b: w('两','liǎng',3,'two (of something)'), tip: 'Èr is for counting and maths. Liǎng goes before a measure word: liǎng bēi.' },
 { hot: 1, a: w('一杯','yì bēi',41,'one cup',11), b: w('一百','yì bǎi',43,'one hundred',13), tip: 'Yì bēi ends high, like “eBay”. Yì bǎi ends low, like “ee-bye”.' },
 { a: w('十四','shí.sì',24,'fourteen'), b: w('四十','sì.shí',42,'forty'), tip: 'Fourteen: rise, then fall. Forty: fall, then rise.' }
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
// Every two-syllable tone pair: first tone 1 to 4, second tone 1 to 4 or light. Three words each.
// The 3+3 cell is written 3+3 but spoken 2+3, so either answer counts there.
const CELLS = [];
const TONE_PAIRS = {
 '1-1': [w('今天','jīn.tiān',11,'today'), w('飞机','fēi.jī',11,'airplane'), w('咖啡','kā.fēi',11,'coffee')],
 '1-2': [w('中国','zhōng.guó',12,'China'), w('欢迎','huān.yíng',12,'welcome'), w('今年','jīn.nián',12,'this year')],
 '1-3': [w('喝水','hē shuǐ',13,'drink water'), w('身体','shēn.tǐ',13,'body, health'), w('开始','kāi.shǐ',13,'begin')],
 '1-4': [w('医院','yī.yuàn',14,'hospital'), w('高兴','gāo.xìng',14,'happy'), w('交易','jiāo.yì',14,'trade, deal')],
 '1-0': [w('妈妈','mā.ma',10,'mom'), w('杯子','bēi.zi',10,'cup'), w('东西','dōng.xi',10,'thing')],
 '2-1': [w('明天','míng.tiān',21,'tomorrow'), w('房间','fáng.jiān',21,'room'), w('昨天','zuó.tiān',21,'yesterday')],
 '2-2': [w('学习','xué.xí',22,'study'), w('银行','yín.háng',22,'bank'), w('同学','tóng.xué',22,'classmate')],
 '2-3': [w('苹果','píng.guǒ',23,'apple'), w('牛奶','niú.nǎi',23,'milk'), w('没有','méi.yǒu',23,'not have')],
 '2-4': [w('学校','xué.xiào',24,'school'), w('迟到','chí.dào',24,'be late'), w('白色','bái.sè',24,'white')],
 '2-0': [w('朋友','péng.you',20,'friend'), w('名字','míng.zi',20,'name'), w('爷爷','yé.ye',20,'grandpa')],
 '3-1': [w('老师','lǎo.shī',31,'teacher'), w('好吃','hǎo.chī',31,'tasty'), w('每天','měi.tiān',31,'every day')],
 '3-2': [w('女儿','nǚ.ér',32,'daughter'), w('美国','Měi.guó',32,'USA'), w('小时','xiǎo.shí',32,'hour')],
 '3-3': [w('你好','nǐ hǎo',23,'hello',33), w('可以','kě.yǐ',23,'can, may',33), w('水果','shuǐ.guǒ',23,'fruit',33)],
 '3-4': [w('米饭','mǐ.fàn',34,'cooked rice'), w('可乐','kě.lè',34,'Coke'), w('考试','kǎo.shì',34,'exam')],
 '3-0': [w('喜欢','xǐ.huan',30,'like'), w('你们','nǐ.men',30,'you all'), w('椅子','yǐ.zi',30,'chair')],
 '4-1': [w('大家','dà.jiā',41,'everyone'), w('面包','miàn.bāo',41,'bread'), w('汽车','qì.chē',41,'car')],
 '4-2': [w('上学','shàng.xué',42,'go to school'), w('问题','wèn.tí',42,'question'), w('大学','dà.xué',42,'university')],
 '4-3': [w('下午','xià.wǔ',43,'afternoon'), w('汉语','hàn.yǔ',43,'Chinese language'), w('汽水','qì.shuǐ',43,'soda')],
 '4-4': [w('再见','zài.jiàn',44,'goodbye'), w('现在','xiàn.zài',44,'now'), w('日内','rì.nèi',44,'intraday')],
 '4-0': [w('谢谢','xiè.xie',40,'thank you'), w('弟弟','dì.di',40,'younger brother'), w('爸爸','bà.ba',40,'dad')]
};
for (const [cell, list] of Object.entries(TONE_PAIRS)) { CELLS.push(cell); list.forEach(x => x.cell = cell); }
// Spoken tone changes. k = the syllable that is asked about; py is what you hear, pb what is written.
const sd = (rule, hz, pb, py, b, t, k, en) => ({ ...w(hz, py, t, en, b), pb, k, rule });
const RULES = {
 33: ['Third before third', 'A third tone before another third tone is said as a rising tone.'],
 3: ['Third stays low', 'A third tone before tones 1, 2 or 4 stays low. Only a following third tone makes it rise.'],
 yi: ['一 changes', '一 falls (yì) before tones 1, 2 and 3, and rises (yí) before tone 4. It stays high (yī) when counting or at the end.'],
 bu: ['不 changes', '不 rises (bú) before a falling fourth tone. Everywhere else it falls (bù).']
};
const SANDHI = [
 sd(33,'你好','nǐ hǎo','ní hǎo',33,23,0,'hello'), sd(33,'很好','hěn hǎo','hén hǎo',33,23,0,'very good'), sd(33,'可以','kě.yǐ','ké.yǐ',33,23,0,'can, may'),
 sd(33,'水果','shuǐ.guǒ','shuí.guǒ',33,23,0,'fruit'), sd(33,'炒股','chǎo.gǔ','cháo.gǔ',33,23,0,'trade stocks'), sd(33,'手表','shǒu.biǎo','shóu.biǎo',33,23,0,'watch'),
 sd(33,'很可爱','hěn kě.ài','hén kě.ài',334,234,0,'(very) cute'),
 sd(3,'好吃','hǎo.chī','hǎo.chī',31,31,0,'tasty'), sd(3,'很忙','hěn máng','hěn máng',32,32,0,'very busy'), sd(3,'米饭','mǐ.fàn','mǐ.fàn',34,34,0,'cooked rice'),
 sd('yi','一杯','yī bēi','yì bēi',11,41,0,'one cup'), sd('yi','一点儿','yī.diǎnr','yì.diǎnr',13,43,0,'a little'), sd('yi','一天','yī tiān','yì tiān',11,41,0,'one day'),
 sd('yi','一起','yī.qǐ','yì.qǐ',13,43,0,'together'), sd('yi','一年','yī nián','yì nián',12,42,0,'one year'),
 sd('yi','一个','yī.gè','yí.ge',14,20,0,'one (of something)'), sd('yi','一块','yī kuài','yí kuài',14,24,0,'one yuan, one piece'), sd('yi','一样','yī.yàng','yí.yàng',14,24,0,'the same'), sd('yi','一下','yī.xià','yí.xià',14,24,0,'a moment'),
 sd('yi','十一','shí.yī','shí.yī',21,21,1,'eleven'), sd('yi','第一','dì.yī','dì.yī',41,41,1,'first'),
 sd('bu','不客气','bù kè.qi','bú kè.qi',440,240,0,'you’re welcome'), sd('bu','不对','bù duì','bú duì',44,24,0,'not right'), sd('bu','不要','bù yào','bú yào',44,24,0,'don’t want'),
 sd('bu','不是','bù shì','bú shì',44,24,0,'is not'), sd('bu','不错','bù.cuò','bú.cuò',44,24,0,'not bad'),
 sd('bu','不好','bù hǎo','bù hǎo',43,43,0,'not good'), sd('bu','不喝','bù hē','bù hē',41,41,0,'don’t drink'), sd('bu','不忙','bù máng','bù máng',42,42,0,'not busy'), sd('bu','不喜欢','bù xǐ.huan','bù xǐ.huan',430,430,0,'don’t like')
];
// Every word that is spoken aloud, for the clip maker.
const SPOKEN = [...new Set([...PAIRS.flatMap(p => [p.a.hz, p.b.hz]), ...ONE, ...TWO, ...Object.values(TONE_PAIRS).flat(), ...SANDHI].map(x => typeof x === 'string' ? x : x.hz))];
if (typeof module !== 'undefined') module.exports = { PAIRS, ONE, TWO, TONE_PAIRS, CELLS, SANDHI, RULES, SPOKEN };
