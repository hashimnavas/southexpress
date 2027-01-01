// Everything the game teaches. Each thing has a sound (/grade1/s/<id>.mp3); words also have a picture (/grade1/p/<pic>.svg) and a meaning.
const letter = (id, t) => ({ id, l: 'ml', kind: 'letter', t });
const ml = (id, t, en, pic, first = '') => ({ id, l: 'ml', kind: 'word', t, en, pic, first });
const ar = (id, t, en, pic) => ({ id, l: 'ar', kind: 'word', t, en, pic });
const LIST = [
  letter('m-a', 'അ'), letter('m-aa', 'ആ'), letter('m-i', 'ഇ'), letter('m-ii', 'ഈ'), letter('m-u', 'ഉ'), letter('m-uu', 'ഊ'), letter('m-ru', 'ഋ'),
  letter('m-e', 'എ'), letter('m-ee', 'ഏ'), letter('m-ai', 'ഐ'), letter('m-o', 'ഒ'), letter('m-oo', 'ഓ'), letter('m-au', 'ഔ'), letter('m-am', 'അം'),
  ml('amma', 'അമ്മ', 'mother', 'mother', 'm-a'), ml('achan', 'അച്ഛൻ', 'father', 'father', 'm-a'), ml('muthassi', 'മുത്തശ്ശി', 'grandmother', 'grandma'), ml('muthassan', 'മുത്തശ്ശൻ', 'grandfather', 'grandpa'), ml('kunju', 'കുഞ്ഞ്', 'baby', 'baby'),
  ml('ari', 'അരി', 'rice', 'rice', 'm-a'), ml('aana', 'ആന', 'elephant', 'elephant', 'm-aa'), ml('aama', 'ആമ', 'tortoise', 'tortoise', 'm-aa'),
  ml('ila', 'ഇല', 'leaf', 'leaf', 'm-i'), ml('inchi', 'ഇഞ്ചി', 'ginger', 'ginger', 'm-i'), ml('eecha', 'ഈച്ച', 'fly', 'fly', 'm-ii'), ml('eenthappana', 'ഈന്തപ്പന', 'date palm', 'palm', 'm-ii'),
  ml('urumbu', 'ഉറുമ്പ്', 'ant', 'ant', 'm-u'), ml('ulli', 'ഉള്ളി', 'onion', 'onion', 'm-u'), ml('oonu', 'ഊണ്', 'meal', 'meal', 'm-uu'), ml('oonjal', 'ഊഞ്ഞാൽ', 'swing', 'swing', 'm-uu'),
  ml('veedu', 'വീട്', 'house', 'house'), ml('paal', 'പാൽ', 'milk', 'milk'), ml('vellam', 'വെള്ളം', 'water', 'water'), ml('poocha', 'പൂച്ച', 'cat', 'cat'), ml('panthu', 'പന്ത്', 'ball', 'ball'),
  ml('rishi', 'ഋഷി', 'sage', 'sage', 'm-ru'), ml('rishabham', 'ഋഷഭം', 'bull', 'bull', 'm-ru'), ml('eli', 'എലി', 'mouse', 'mouse', 'm-e'), ml('ettu', 'എട്ട്', 'eight', 'n8', 'm-e'),
  ml('eni', 'ഏണി', 'ladder', 'ladder', 'm-ee'), ml('ezhu', 'ഏഴ്', 'seven', 'n7', 'm-ee'), ml('ice', 'ഐസ്', 'ice', 'ice', 'm-ai'), ml('icecream', 'ഐസ്ക്രീം', 'ice cream', 'icecream', 'm-ai'),
  ml('ottakam', 'ഒട്ടകം', 'camel', 'camel', 'm-o'), ml('onnu', 'ഒന്ന്', 'one', 'n1', 'm-o'), ml('orange', 'ഓറഞ്ച്', 'orange', 'orange', 'm-oo'), ml('auto', 'ഓട്ടോ', 'auto rickshaw', 'auto', 'm-oo'),
  ml('aushadham', 'ഔഷധം', 'medicine', 'medicine', 'm-au'), ml('ambujam', 'അംബുജം', 'lotus', 'lotus', 'm-am'),
  ar('salam', 'السَّلامُ عَلَيْكُمْ', 'peace be upon you (hello)', 'hello'), ar('sabah', 'صَباحُ الخَيْرِ', 'good morning', 'morning'), ar('masa', 'مَساءُ الخَيْرِ', 'good evening', 'evening'), ar('shukran', 'شُكْرًا', 'thank you', 'thanks'), ar('maa', 'مَعَ السَّلامَةِ', 'goodbye', 'bye'),
  ar('masmuka', 'ما اسْمُكَ؟', 'what is your name?', 'askname'), ar('ismi', 'اِسْمي', 'my name is', 'badge'), ar('walad', 'أَنا وَلَد', 'I am a boy', 'boy'), ar('bint', 'أَنا بِنْت', 'I am a girl', 'girl'), ar('naam', 'نَعَم', 'yes', 'yes'), ar('la', 'لا', 'no', 'no'),
  ar('saeed', 'سَعيد', 'happy', 'happy'), ar('hazeen', 'حَزين', 'sad', 'sad'), ar('ghadib', 'غاضِب', 'angry', 'angry'), ar('khaif', 'خائِف', 'scared', 'scared'), ar('taban', 'تَعْبان', 'tired', 'tired'),
  ar('ahmar', 'أَحْمَر', 'red', 'red'), ar('azraq', 'أَزْرَق', 'blue', 'blue'), ar('akhdar', 'أَخْضَر', 'green', 'green'), ar('asfar', 'أَصْفَر', 'yellow', 'yellow'), ar('aswad', 'أَسْوَد', 'black', 'black'), ar('abyad', 'أَبْيَض', 'white', 'white'),
  ar('wahid', 'واحِد', 'one', 'n1'), ar('ithnan', 'اِثْنان', 'two', 'n2'), ar('thalatha', 'ثَلاثَة', 'three', 'n3'), ar('arbaa', 'أَرْبَعَة', 'four', 'n4'), ar('khamsa', 'خَمْسَة', 'five', 'n5'),
  ar('sitta', 'سِتَّة', 'six', 'n6'), ar('sabaa', 'سَبْعَة', 'seven', 'n7'), ar('thamaniya', 'ثَمانِيَة', 'eight', 'n8'), ar('tisaa', 'تِسْعَة', 'nine', 'n9'), ar('ashara', 'عَشَرَة', 'ten', 'n10'),
  ar('daira', 'دائِرَة', 'circle', 'circle'), ar('murabba', 'مُرَبَّع', 'square', 'square'), ar('muthallath', 'مُثَلَّث', 'triangle', 'triangle'), ar('mustatil', 'مُسْتَطيل', 'rectangle', 'rectangle'),
];
export const ITEMS = Object.fromEntries(LIST.map((x) => [x.id, x]));
// What the voice says in English.
export const SAY = {
  listen: 'Tap each picture and listen!', letters: 'Tap each letter and listen!', balloon: 'Pop the right balloon!', auto: 'Drive through the right gate!', coconut: 'Catch the right coconut!', penalty: 'Shoot at the right one!', croc: 'Feed the crocodile!', boss: 'Beat the monster!',
  write: 'Now write it yourself!', hearwrite: 'Write what you hear!', trace: 'Colour the letter with your finger!', test: 'Test time! You need eight out of ten.', bosstest: 'Big boss test! You need twelve out of fifteen.', great: 'Great job!', super: 'Super!', yes: 'Yes!', again: 'Oops! Listen again.', pass: 'You did it! The next level is open!', fail: 'So close! Let us practise and try again.', welcome: 'Welcome back! Tap the yellow circle to play.',
};
