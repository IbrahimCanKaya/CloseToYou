// "Beni ne kadar tanıyorsun?" soru bankası.
// Her soruda iki yazım var: sen = soru kimin hakkındaysa ona, o = tahmin eden partnere ({ad} yerine isim gelir).
// Şıklar iki yazımda da aynı olduğu için kişiye göre değişmeyen ifadeler seçildi.
// Yeni soru eklerken iki dile de ekle ve 4 şık ver.

const S = (tr, en) => ({ tr, en });

export const TANIMA_SORULARI = [
  S(
    { sen: 'En sevdiğin mevsim hangisi?', o: '{ad} en çok hangi mevsimi sever?', s: ['İlkbahar', 'Yaz', 'Sonbahar', 'Kış'] },
    { sen: 'What is your favorite season?', o: "What is {ad}'s favorite season?", s: ['Spring', 'Summer', 'Autumn', 'Winter'] },
  ),
  S(
    { sen: 'Kendini nasıl tanımlarsın?', o: '{ad} kendini nasıl tanımlar?', s: ['Sabah insanı', 'Gece kuşu', 'Öğle uykucusu', 'Her saat uykulu'] },
    { sen: 'How would you describe yourself?', o: 'How would {ad} describe themselves?', s: ['Morning person', 'Night owl', 'Nap lover', 'Always sleepy'] },
  ),
  S(
    { sen: 'Hayalindeki tatil hangisi?', o: '{ad} nasıl bir tatil hayal eder?', s: ['Deniz kenarı', 'Dağ evi', 'Şehir turu', 'Evde dinlenmek'] },
    { sen: 'What is your dream holiday?', o: "What is {ad}'s dream holiday?", s: ['Beach', 'Mountain cabin', 'City trip', 'Resting at home'] },
  ),
  S(
    { sen: 'Bu yemeklerden en çok hangisini seversin?', o: '{ad} bu yemeklerden en çok hangisini sever?', s: ['Pizza', 'Döner', 'Sushi', 'Ev yemeği'] },
    { sen: 'Which of these foods do you like most?', o: 'Which of these foods does {ad} like most?', s: ['Pizza', 'Kebab', 'Sushi', 'Home cooking'] },
  ),
  S(
    { sen: 'Güne ne içerek başlarsın?', o: '{ad} güne ne içerek başlar?', s: ['Çay', 'Kahve', 'Meyve suyu', 'Su yeter'] },
    { sen: 'What do you drink to start your day?', o: 'What does {ad} drink to start the day?', s: ['Tea', 'Coffee', 'Juice', 'Just water'] },
  ),
  S(
    { sen: 'En sevdiğin film türü hangisi?', o: '{ad} en çok hangi tür filmi sever?', s: ['Komedi', 'Korku', 'Romantik', 'Aksiyon'] },
    { sen: 'What is your favorite movie genre?', o: "What is {ad}'s favorite movie genre?", s: ['Comedy', 'Horror', 'Romance', 'Action'] },
  ),
  S(
    { sen: 'Hangi tatlıya hayır diyemezsin?', o: '{ad} hangi tatlıya hayır diyemez?', s: ['Çikolata', 'Baklava', 'Dondurma', 'Sütlaç'] },
    { sen: "Which dessert can't you say no to?", o: "Which dessert can't {ad} say no to?", s: ['Chocolate', 'Baklava', 'Ice cream', 'Rice pudding'] },
  ),
  S(
    { sen: 'Hangi evcil hayvanı isterdin?', o: '{ad} hangi evcil hayvanı isterdi?', s: ['Kedi', 'Köpek', 'Kuş', 'Hiçbiri'] },
    { sen: 'Which pet would you like to have?', o: 'Which pet would {ad} like to have?', s: ['Cat', 'Dog', 'Bird', 'None'] },
  ),
  S(
    { sen: 'Hangi süper gücü seçerdin?', o: '{ad} hangi süper gücü seçerdi?', s: ['Uçmak', 'Işınlanmak', 'Görünmezlik', 'Zihin okumak'] },
    { sen: 'Which superpower would you choose?', o: 'Which superpower would {ad} choose?', s: ['Flying', 'Teleporting', 'Invisibility', 'Mind reading'] },
  ),
  S(
    { sen: 'Sinirlenince ne yaparsın?', o: '{ad} sinirlenince ne yapar?', s: ['Sessizleşmek', 'Söylenmek', 'Dışarı çıkmak', 'Bir şeyler yemek'] },
    { sen: 'What do you do when you get angry?', o: 'What does {ad} do when angry?', s: ['Go quiet', 'Grumble', 'Go outside', 'Eat something'] },
  ),
  S(
    { sen: 'İdeal hafta sonun nasıl geçer?', o: '{ad} hafta sonunu en çok nasıl geçirmek ister?', s: ['Uzun uzun uyumak', 'Dışarı çıkmak', 'Dizi izlemek', 'Oyun oynamak'] },
    { sen: 'What does your ideal weekend look like?', o: "What does {ad}'s ideal weekend look like?", s: ['Sleeping in', 'Going out', 'Binge-watching', 'Playing games'] },
  ),
  S(
    { sen: 'En çok hangi müziği dinlersin?', o: '{ad} en çok hangi müziği dinler?', s: ['Pop', 'Rap', 'Rock', 'Türkü / Arabesk'] },
    { sen: 'What music do you listen to most?', o: 'What music does {ad} listen to most?', s: ['Pop', 'Hip-hop', 'Rock', 'Folk'] },
  ),
  S(
    { sen: 'En sevdiğin renk hangisi?', o: '{ad} en çok hangi rengi sever?', s: ['Mavi', 'Kırmızı', 'Siyah', 'Yeşil'] },
    { sen: 'What is your favorite color?', o: "What is {ad}'s favorite color?", s: ['Blue', 'Red', 'Black', 'Green'] },
  ),
  S(
    { sen: 'Nasıl mesajlaşmayı seversin?', o: '{ad} nasıl mesajlaşmayı sever?', s: ['Uzun mesajlar', 'Kısa ve öz', 'Sesli mesaj', 'Sadece emoji'] },
    { sen: 'How do you like to text?', o: 'How does {ad} like to text?', s: ['Long messages', 'Short and sweet', 'Voice notes', 'Just emojis'] },
  ),
  S(
    { sen: 'En çok neden korkarsın?', o: '{ad} en çok neden korkar?', s: ['Örümcek', 'Yükseklik', 'Karanlık', 'Yalnız kalmak'] },
    { sen: 'What are you most afraid of?', o: 'What is {ad} most afraid of?', s: ['Spiders', 'Heights', 'The dark', 'Being alone'] },
  ),
  S(
    { sen: 'Sabah alarm çalınca ne olur?', o: 'Sabah alarm çalınca {ad} ne yapar?', s: ['İlk çalışta kalkmak', 'Birkaç kez ertelemek', 'Alarmı hiç duymamak', 'Alarm kurmamak'] },
    { sen: 'What happens when your alarm goes off?', o: "What happens when {ad}'s alarm goes off?", s: ['Up at once', 'Snooze a few times', 'Never hear it', 'No alarm at all'] },
  ),
  S(
    { sen: 'En çok hangi hediyeye sevinirsin?', o: '{ad} en çok hangi hediyeye sevinir?', s: ['Sürpriz bir eşya', 'El yapımı bir şey', 'Birlikte bir deneyim', 'Bir mektup'] },
    { sen: 'Which gift would make you happiest?', o: 'Which gift would make {ad} happiest?', s: ['A surprise item', 'Something handmade', 'An experience together', 'A letter'] },
  ),
  S(
    { sen: 'Sana sevildiğini en çok ne hissettirir?', o: '{ad} kendini en çok ne zaman sevilmiş hisseder?', s: ['Güzel sözler', 'Sarılmak', 'Birlikte vakit', 'Küçük sürprizler'] },
    { sen: 'What makes you feel most loved?', o: 'What makes {ad} feel most loved?', s: ['Kind words', 'Hugs', 'Time together', 'Little surprises'] },
  ),
  S(
    { sen: 'Birlikteyken yaptığınız şeylerden en çok neyi özlüyorsun?', o: '{ad} birlikteyken yaptığınız şeylerden en çok neyi özlüyor?', s: ['Sarılmak', 'Birlikte yemek', 'Yan yana yürümek', 'Sessizce oturmak'] },
    { sen: 'What do you miss most about being together?', o: 'What does {ad} miss most about being together?', s: ['Hugging', 'Eating together', 'Walking side by side', 'Sitting quietly'] },
  ),
  S(
    { sen: 'Hayalindeki buluşma hangisi?', o: '{ad} nasıl bir buluşma hayal eder?', s: ['Akşam yemeği', 'Sinema', 'Uzun bir yürüyüş', 'Evde film gecesi'] },
    { sen: 'What is your dream date?', o: "What is {ad}'s dream date?", s: ['Dinner out', 'Cinema', 'A long walk', 'Movie night at home'] },
  ),
  S(
    { sen: 'Küsünce nasıl barışırsın?', o: '{ad} küsünce nasıl barışır?', s: ['Hemen barışmak', 'Önce biraz soğumak', 'Konuşup çözmek', 'Sürprizle gönül almak'] },
    { sen: 'How do you make up after a fight?', o: 'How does {ad} make up after a fight?', s: ['Make up right away', 'Cool down first', 'Talk it through', 'A sweet surprise'] },
  ),
  S(
    { sen: 'Telefonda en çok nerede vakit geçirirsin?', o: '{ad} telefonda en çok nerede vakit geçirir?', s: ['Instagram', 'TikTok', 'WhatsApp', 'YouTube'] },
    { sen: 'Where do you spend most time on your phone?', o: 'Where does {ad} spend most time on the phone?', s: ['Instagram', 'TikTok', 'WhatsApp', 'YouTube'] },
  ),
  S(
    { sen: 'En sevdiğin yolculuk şekli hangisi?', o: '{ad} en çok nasıl yolculuk etmeyi sever?', s: ['Uçak', 'Tren', 'Araba', 'Otobüs'] },
    { sen: 'How do you like to travel most?', o: 'How does {ad} like to travel most?', s: ['Plane', 'Train', 'Car', 'Bus'] },
  ),
  S(
    { sen: 'Senin için ideal kahvaltı hangisi?', o: '{ad} kahvaltıda en çok neyi sever?', s: ['Serpme kahvaltı', 'Simit ve çay', 'Tost', 'Kahvaltı yapmamak'] },
    { sen: 'What is your ideal breakfast?', o: "What is {ad}'s ideal breakfast?", s: ['A big spread', 'Bagel and tea', 'Toastie', 'Skipping it'] },
  ),
  S(
    { sen: 'Boş bir akşamı neyle geçirirsin?', o: '{ad} boş bir akşamı neyle geçirir?', s: ['Dizi', 'Film', 'Kitap', 'Oyun'] },
    { sen: 'How do you spend a free evening?', o: 'How does {ad} spend a free evening?', s: ['A series', 'A movie', 'A book', 'A game'] },
  ),
  S(
    { sen: 'En sevdiğin hava hangisi?', o: '{ad} en çok hangi havayı sever?', s: ['Güneşli', 'Yağmurlu', 'Karlı', 'Serin ve bulutlu'] },
    { sen: 'What is your favorite weather?', o: "What is {ad}'s favorite weather?", s: ['Sunny', 'Rainy', 'Snowy', 'Cool and cloudy'] },
  ),
  S(
    { sen: 'Beklenmedik bir para gelse ne yaparsın?', o: '{ad} beklenmedik bir para gelse ne yapar?', s: ['Biriktirmek', 'Hemen harcamak', 'Güzel bir yemek', 'Seyahat için saklamak'] },
    { sen: 'What would you do with unexpected money?', o: 'What would {ad} do with unexpected money?', s: ['Save it', 'Spend it right away', 'A fancy meal', 'Save it for travel'] },
  ),
  S(
    { sen: 'Bir partide seni nerede buluruz?', o: 'Bir partide {ad} nerede bulunur?', s: ['Dans pistinde', 'Köşede sohbette', 'Yemek masasında', 'Erkenden evde'] },
    { sen: 'Where would we find you at a party?', o: 'Where would we find {ad} at a party?', s: ['On the dance floor', 'Chatting in a corner', 'At the snack table', 'Home early'] },
  ),
  S(
    { sen: 'En sevdiğin spor hangisi?', o: '{ad} en çok hangi sporu sever?', s: ['Futbol', 'Basketbol', 'Voleybol', 'Hiçbiri'] },
    { sen: 'What is your favorite sport?', o: "What is {ad}'s favorite sport?", s: ['Football', 'Basketball', 'Volleyball', 'None'] },
  ),
  S(
    { sen: 'En sevdiğin meyve hangisi?', o: '{ad} en çok hangi meyveyi sever?', s: ['Çilek', 'Karpuz', 'Muz', 'Elma'] },
    { sen: 'What is your favorite fruit?', o: "What is {ad}'s favorite fruit?", s: ['Strawberry', 'Watermelon', 'Banana', 'Apple'] },
  ),
  S(
    { sen: 'Okulda en sevdiğin ders hangisiydi?', o: '{ad} okulda en çok hangi dersi severdi?', s: ['Matematik', 'Edebiyat', 'Tarih', 'Beden eğitimi'] },
    { sen: 'What was your favorite subject at school?', o: "What was {ad}'s favorite subject at school?", s: ['Maths', 'Literature', 'History', 'P.E.'] },
  ),
  S(
    { sen: 'Ne kadar düzenlisin?', o: '{ad} ne kadar düzenlidir?', s: ['Çok düzenli', 'Düzenli dağınık', 'Biraz dağınık', 'Tam bir kaos'] },
    { sen: 'How tidy are you?', o: 'How tidy is {ad}?', s: ['Very tidy', 'Organized chaos', 'A bit messy', 'Total chaos'] },
  ),
  S(
    { sen: 'Yemek yapmakta ne kadar iyisin?', o: '{ad} yemek yapmakta ne kadar iyi?', s: ['Şef seviyesinde', 'İdare eder', 'Sadece yumurta', 'Mutfakla arası yok'] },
    { sen: 'How good are you at cooking?', o: 'How good is {ad} at cooking?', s: ['Chef level', 'Gets by', 'Eggs only', 'Avoids the kitchen'] },
  ),
  S(
    { sen: 'İleride nerede yaşamak istersin?', o: '{ad} ileride nerede yaşamak ister?', s: ['Büyük bir şehir', 'Sahil kasabası', 'Köy evi', 'Yurt dışı'] },
    { sen: 'Where would you like to live one day?', o: 'Where would {ad} like to live one day?', s: ['A big city', 'A seaside town', 'A country house', 'Abroad'] },
  ),
  S(
    { sen: 'En sevdiğin dondurma hangisi?', o: '{ad} en çok hangi dondurmayı sever?', s: ['Çikolatalı', 'Vanilyalı', 'Çilekli', 'Limonlu'] },
    { sen: 'What is your favorite ice cream?', o: "What is {ad}'s favorite ice cream?", s: ['Chocolate', 'Vanilla', 'Strawberry', 'Lemon'] },
  ),
  S(
    { sen: 'Uyanınca ilk ne yaparsın?', o: '{ad} uyanınca ilk ne yapar?', s: ['Telefona bakmak', 'Yüz yıkamak', 'Çay ya da kahve', 'Tekrar uyumak'] },
    { sen: 'What do you do first when you wake up?', o: 'What does {ad} do first after waking up?', s: ['Check the phone', 'Wash up', 'Tea or coffee', 'Go back to sleep'] },
  ),
  S(
    { sen: 'En çok hangi tür oyunları seversin?', o: '{ad} en çok hangi tür oyunları sever?', s: ['Strateji', 'Aksiyon', 'Bulmaca', 'Hiçbiri'] },
    { sen: 'What kind of games do you like most?', o: 'What kind of games does {ad} like most?', s: ['Strategy', 'Action', 'Puzzle', 'None'] },
  ),
  S(
    { sen: 'Moralin bozukken sana ne iyi gelir?', o: '{ad} moralsizken ona en çok ne iyi gelir?', s: ['Müzik dinlemek', 'Biriyle konuşmak', 'Uyumak', 'Bir şeyler atıştırmak'] },
    { sen: 'What helps when you feel down?', o: 'What helps {ad} when feeling down?', s: ['Music', 'Talking to someone', 'Sleeping', 'Snacking'] },
  ),
  S(
    { sen: 'Telefonunda en çok ne fotoğrafı var?', o: '{ad} telefonunda en çok ne fotoğrafı vardır?', s: ['Manzara', 'Selfie', 'Yemek', 'Ekran görüntüsü'] },
    { sen: 'What fills your phone gallery the most?', o: "What fills {ad}'s phone gallery the most?", s: ['Landscapes', 'Selfies', 'Food', 'Screenshots'] },
  ),
  S(
    { sen: 'Hangi şehre gitmeyi çok istersin?', o: '{ad} hangi şehre gitmeyi çok ister?', s: ['Paris', 'Tokyo', 'New York', 'Roma'] },
    { sen: 'Which city would you love to visit?', o: 'Which city would {ad} love to visit?', s: ['Paris', 'Tokyo', 'New York', 'Rome'] },
  ),
  S(
    { sen: 'En sevdiğin çiçek hangisi?', o: '{ad} en çok hangi çiçeği sever?', s: ['Gül', 'Papatya', 'Lale', 'Ayçiçeği'] },
    { sen: 'What is your favorite flower?', o: "What is {ad}'s favorite flower?", s: ['Rose', 'Daisy', 'Tulip', 'Sunflower'] },
  ),
  S(
    { sen: 'Hangi hayvana daha çok benziyorsun?', o: '{ad} hangi hayvana daha çok benzer?', s: ['Kedi', 'Köpek', 'Baykuş', 'Panda'] },
    { sen: 'Which animal are you most like?', o: 'Which animal is {ad} most like?', s: ['Cat', 'Dog', 'Owl', 'Panda'] },
  ),
  S(
    { sen: 'Bir gün izin olsa ne yaparsın?', o: '{ad} bir gün izin olsa ne yapar?', s: ['Uyumak', 'Gezmek', 'Arkadaşlarla buluşmak', 'Ev işleri'] },
    { sen: 'What would you do with a day off?', o: 'What would {ad} do with a day off?', s: ['Sleep', 'Explore', 'Meet friends', 'Chores'] },
  ),
  S(
    { sen: 'Hangi mutfağı daha çok seversin?', o: '{ad} hangi mutfağı daha çok sever?', s: ['Türk', 'İtalyan', 'Uzak Doğu', 'Meksika'] },
    { sen: 'Which cuisine do you love most?', o: 'Which cuisine does {ad} love most?', s: ['Turkish', 'Italian', 'Asian', 'Mexican'] },
  ),
  S(
    { sen: 'Acıya dayanıklılığın nasıl?', o: '{ad} acı yemeğe ne kadar dayanır?', s: ['Acısız', 'Az acılı', 'Acılı', 'Ne kadar acı o kadar iyi'] },
    { sen: 'How do you handle spicy food?', o: 'How does {ad} handle spicy food?', s: ['No spice', 'A little', 'I like it hot', 'The hotter the better'] },
  ),
  S(
    { sen: 'Hangi sosyal medya seni en çok yorar?', o: '{ad} en çok hangi sosyal medyadan yorulur?', s: ['Instagram', 'TikTok', 'X (Twitter)', 'Hiçbiri'] },
    { sen: 'Which social media tires you most?', o: 'Which social media tires {ad} most?', s: ['Instagram', 'TikTok', 'X (Twitter)', 'None'] },
  ),
  S(
    { sen: 'Hangi ev işinden nefret edersin?', o: '{ad} hangi ev işinden nefret eder?', s: ['Bulaşık', 'Çamaşır', 'Ütü', 'Toz almak'] },
    { sen: 'Which chore do you hate most?', o: 'Which chore does {ad} hate most?', s: ['Dishes', 'Laundry', 'Ironing', 'Dusting'] },
  ),
  S(
    { sen: 'Sabah mı duş alırsın akşam mı?', o: '{ad} duşu ne zaman alır?', s: ['Sabah', 'Akşam', 'İkisi de', 'Canı ne zaman isterse'] },
    { sen: 'Do you shower in the morning or evening?', o: 'When does {ad} usually shower?', s: ['Morning', 'Evening', 'Both', 'Whenever'] },
  ),
  S(
    { sen: 'Nasıl uyumayı seversin?', o: '{ad} nasıl uyumayı sever?', s: ['Tamamen karanlık', 'Hafif ışık', 'Müzik ya da ses', 'Televizyon açık'] },
    { sen: 'How do you like to sleep?', o: 'How does {ad} like to sleep?', s: ['Pitch dark', 'Dim light', 'Music or sounds', 'TV on'] },
  ),
  S(
    { sen: 'Ortalama kaç saat uyursun?', o: '{ad} ortalama kaç saat uyur?', s: ['5 saatten az', '6-7 saat', '8 saat', '9 saatten fazla'] },
    { sen: 'How many hours do you usually sleep?', o: 'How many hours does {ad} usually sleep?', s: ['Less than 5', '6-7', '8', 'More than 9'] },
  ),
  S(
    { sen: 'Hangi dönemde yaşamak isterdin?', o: '{ad} hangi dönemde yaşamak isterdi?', s: ['Antik çağ', 'Orta çağ', "80'ler", 'Gelecek'] },
    { sen: 'Which era would you like to live in?', o: 'Which era would {ad} like to live in?', s: ['Ancient times', 'Middle Ages', 'The 80s', 'The future'] },
  ),
  S(
    { sen: 'Sabah ilk mesajı kime atarsın?', o: '{ad} sabah ilk mesajı kime atar?', s: ['Sevgiliye', 'Aileye', 'Arkadaş grubuna', 'Kimseye'] },
    { sen: 'Who do you text first in the morning?', o: 'Who does {ad} text first in the morning?', s: ['Partner', 'Family', 'Friend group', 'Nobody'] },
  ),
  S(
    { sen: 'Bir film izlerken ne yaparsın?', o: '{ad} film izlerken ne yapar?', s: ['Sessizce izlemek', 'Sürekli yorum yapmak', 'Telefona bakmak', 'Uyuyakalmak'] },
    { sen: 'What do you do while watching a movie?', o: 'What does {ad} do while watching a movie?', s: ['Watch quietly', 'Comment nonstop', 'Check the phone', 'Fall asleep'] },
  ),
  S(
    { sen: 'Sinemada ne yersin?', o: '{ad} sinemada ne yer?', s: ['Patlamış mısır', 'Nachos', 'Çikolata', 'Hiçbir şey'] },
    { sen: 'What do you eat at the cinema?', o: 'What does {ad} eat at the cinema?', s: ['Popcorn', 'Nachos', 'Chocolate', 'Nothing'] },
  ),
  S(
    { sen: 'Hangi kahve senin tarzın?', o: '{ad} hangi kahveyi tercih eder?', s: ['Türk kahvesi', 'Latte', 'Filtre kahve', 'Kahve içmez'] },
    { sen: 'Which coffee is your style?', o: 'Which coffee does {ad} prefer?', s: ['Turkish coffee', 'Latte', 'Filter coffee', 'No coffee'] },
  ),
  S(
    { sen: 'Çayı nasıl içersin?', o: '{ad} çayı nasıl içer?', s: ['Açık', 'Demli', 'Şekerli', 'Çay içmez'] },
    { sen: 'How do you take your tea?', o: 'How does {ad} take tea?', s: ['Light', 'Strong', 'With sugar', 'No tea'] },
  ),
  S(
    { sen: 'Yağmurda ne yaparsın?', o: '{ad} yağmurda ne yapar?', s: ['Şemsiye açmak', 'Islanmayı umursamamak', 'İçeride beklemek', 'Yağmurda yürümek'] },
    { sen: 'What do you do in the rain?', o: 'What does {ad} do in the rain?', s: ['Open an umbrella', "Doesn't care about getting wet", 'Wait inside', 'Walk in the rain'] },
  ),
  S(
    { sen: 'En çok hangi bayramı seversin?', o: '{ad} en çok hangi özel günü sever?', s: ['Yılbaşı', 'Bayramlar', 'Doğum günü', 'Sevgililer Günü'] },
    { sen: 'Which special day do you love most?', o: 'Which special day does {ad} love most?', s: ["New Year's", 'Holidays', 'Birthday', "Valentine's Day"] },
  ),
  S(
    { sen: 'Doğum gününü nasıl kutlamak istersin?', o: '{ad} doğum gününü nasıl kutlamak ister?', s: ['Büyük bir parti', 'Küçük bir akşam yemeği', 'Sadece ikimiz', 'Hiç kutlamamak'] },
    { sen: 'How would you like to celebrate your birthday?', o: 'How would {ad} like to celebrate a birthday?', s: ['A big party', 'A small dinner', 'Just the two of us', 'No celebration'] },
  ),
  S(
    { sen: 'Sürprizleri sever misin?', o: '{ad} sürprizleri sever mi?', s: ['Çok', 'Küçük olursa', 'Önceden bilmeyi tercih', 'Hiç'] },
    { sen: 'Do you like surprises?', o: 'Does {ad} like surprises?', s: ['Loves them', 'Small ones', 'Prefers to know', 'Hates them'] },
  ),
  S(
    { sen: 'Hangisi daha çok seni anlatır?', o: 'Hangisi {ad} için daha doğru?', s: ['İçe dönük', 'Dışa dönük', 'Duruma göre', 'Sosyal kelebek'] },
    { sen: 'Which describes you best?', o: 'Which describes {ad} best?', s: ['Introvert', 'Extrovert', 'Depends', 'Social butterfly'] },
  ),
  S(
    { sen: 'Kararları nasıl verirsin?', o: '{ad} kararları nasıl verir?', s: ['Hemen', 'Uzun uzun düşünerek', 'Başkalarına sorarak', 'Yazı tura atarak'] },
    { sen: 'How do you make decisions?', o: 'How does {ad} make decisions?', s: ['Instantly', 'After long thought', 'By asking others', 'Flip a coin'] },
  ),
  S(
    { sen: 'Geç kalır mısın?', o: '{ad} geç kalır mı?', s: ['Hep erken', 'Tam vaktinde', 'Biraz geç', 'Hep geç'] },
    { sen: 'Are you usually late?', o: 'Is {ad} usually late?', s: ['Always early', 'Right on time', 'A bit late', 'Always late'] },
  ),
  S(
    { sen: 'Telefonunun şarjı genelde kaç?', o: '{ad} telefonunun şarjı genelde kaçtadır?', s: ['%80 üstü', 'Yarı yarıya', '%20 altı', 'Sürekli şarjda'] },
    { sen: 'Where is your phone battery usually?', o: "Where is {ad}'s phone battery usually?", s: ['Above 80%', 'About half', 'Below 20%', 'Always charging'] },
  ),
  S(
    { sen: 'Hangi uygulamayı silemezsin?', o: '{ad} hangi uygulamayı silemez?', s: ['WhatsApp', 'Instagram', 'Spotify', 'Oyunlar'] },
    { sen: 'Which app could you never delete?', o: 'Which app could {ad} never delete?', s: ['WhatsApp', 'Instagram', 'Spotify', 'Games'] },
  ),
  S(
    { sen: 'Bir dizi bitince ne yaparsın?', o: '{ad} bir dizi bitince ne yapar?', s: ['Hemen yenisine başlamak', 'Yas tutmak', 'Baştan izlemek', 'Bir süre ara vermek'] },
    { sen: 'What do you do when a series ends?', o: 'What does {ad} do when a series ends?', s: ['Start a new one', 'Mourn it', 'Rewatch it', 'Take a break'] },
  ),
  S(
    { sen: 'En sevdiğin pizza malzemesi?', o: '{ad} pizzada en çok neyi sever?', s: ['Sucuk', 'Mantar', 'Ekstra peynir', 'Ananas'] },
    { sen: 'What is your favorite pizza topping?', o: "What is {ad}'s favorite pizza topping?", s: ['Pepperoni', 'Mushrooms', 'Extra cheese', 'Pineapple'] },
  ),
  S(
    { sen: 'Patates nasıl olmalı?', o: '{ad} patatesi nasıl sever?', s: ['Kızartma', 'Fırında', 'Püre', 'Haşlama'] },
    { sen: 'How should potatoes be?', o: 'How does {ad} like potatoes?', s: ['Fries', 'Baked', 'Mashed', 'Boiled'] },
  ),
  S(
    { sen: 'Yumurtayı nasıl seversin?', o: '{ad} yumurtayı nasıl sever?', s: ['Haşlanmış', 'Sahanda', 'Omlet', 'Menemen'] },
    { sen: 'How do you like your eggs?', o: 'How does {ad} like eggs?', s: ['Boiled', 'Fried', 'Omelette', 'Scrambled with veggies'] },
  ),
  S(
    { sen: 'Gece acıkınca ne yersin?', o: '{ad} gece acıkınca ne yer?', s: ['Cips', 'Meyve', 'Tost', 'Dondurma'] },
    { sen: 'What do you eat when hungry at night?', o: 'What does {ad} eat when hungry at night?', s: ['Chips', 'Fruit', 'A toastie', 'Ice cream'] },
  ),
  S(
    { sen: "Fast food'da ne söylersin?", o: "{ad} fast food'da ne söyler?", s: ['Hamburger', 'Tavuk', 'Pizza', 'Dürüm'] },
    { sen: 'What do you order at fast food?', o: 'What does {ad} order at fast food?', s: ['Burger', 'Chicken', 'Pizza', 'Wrap'] },
  ),
  S(
    { sen: 'Hangi meşrubatı seçersin?', o: '{ad} hangi içeceği seçer?', s: ['Kola', 'Ayran', 'Limonata', 'Soda'] },
    { sen: 'Which drink would you pick?', o: 'Which drink would {ad} pick?', s: ['Cola', 'Ayran', 'Lemonade', 'Sparkling water'] },
  ),
  S(
    { sen: 'Sence en güzel özelliğin ne?', o: '{ad} kendi en güzel özelliğini ne olarak görür?', s: ['Gülüş', 'Gözler', 'Espriler', 'İyi kalp'] },
    { sen: 'What do you think is your best feature?', o: 'What does {ad} think is their best feature?', s: ['Smile', 'Eyes', 'Humor', 'Kind heart'] },
  ),
  S(
    { sen: 'İnsanlarda ilk neye dikkat edersin?', o: '{ad} insanlarda ilk neye dikkat eder?', s: ['Gözler', 'Gülüş', 'Kıyafet', 'Konuşma'] },
    { sen: 'What do you notice first in people?', o: 'What does {ad} notice first in people?', s: ['Eyes', 'Smile', 'Clothes', 'Way of talking'] },
  ),
  S(
    { sen: 'Seni en çok ne güldürür?', o: '{ad} en çok hangisine güler?', s: ['Komik videolar', 'Kendi espri anlayışı', 'Saçma şakalar', 'Birinin düşmesi'] },
    { sen: 'What makes you laugh most?', o: 'What makes {ad} laugh most?', s: ['Funny videos', 'Own jokes', 'Silly puns', 'People tripping'] },
  ),
  S(
    { sen: 'En çok neye sinirlenirsin?', o: '{ad} en çok neye sinirlenir?', s: ['Geç kalınmasına', 'Yalana', 'Gürültüye', 'Açlığa'] },
    { sen: 'What annoys you most?', o: 'What annoys {ad} most?', s: ['Lateness', 'Lies', 'Noise', 'Being hungry'] },
  ),
  S(
    { sen: 'Ağlatan film izler misin?', o: '{ad} duygusal filmlerde ağlar mı?', s: ['Her seferinde', 'Bazen', 'Gizlice', 'Asla'] },
    { sen: 'Do you cry at sad movies?', o: 'Does {ad} cry at sad movies?', s: ['Every time', 'Sometimes', 'Hides it', 'Never'] },
  ),
  S(
    { sen: 'En çok neyi biriktirirsin?', o: '{ad} en çok neyi biriktirir?', s: ['Fotoğraf', 'Bilet ve hatıra', 'Kıyafet', 'Hiçbir şey'] },
    { sen: 'What do you tend to collect?', o: 'What does {ad} tend to collect?', s: ['Photos', 'Tickets and keepsakes', 'Clothes', 'Nothing'] },
  ),
  S(
    { sen: 'Tarzını nasıl tanımlarsın?', o: '{ad} tarzını nasıl tanımlar?', s: ['Rahat', 'Şık', 'Spor', 'Renkli'] },
    { sen: 'How would you describe your style?', o: 'How would {ad} describe their style?', s: ['Casual', 'Elegant', 'Sporty', 'Colorful'] },
  ),
  S(
    { sen: 'En sevdiğin ayakkabı?', o: '{ad} en çok hangi ayakkabıyı giyer?', s: ['Spor ayakkabı', 'Bot', 'Terlik', 'Klasik'] },
    { sen: 'What shoes do you wear most?', o: 'What shoes does {ad} wear most?', s: ['Sneakers', 'Boots', 'Slippers', 'Dress shoes'] },
  ),
  S(
    { sen: 'Kışın en çok neyi seversin?', o: '{ad} kışın en çok neyi sever?', s: ['Kar', 'Sıcak çikolata', 'Battaniye altında film', 'Kış tatili'] },
    { sen: 'What do you love most about winter?', o: 'What does {ad} love most about winter?', s: ['Snow', 'Hot chocolate', 'Movies under a blanket', 'Winter holiday'] },
  ),
  S(
    { sen: 'Yazın en çok neyi seversin?', o: '{ad} yazın en çok neyi sever?', s: ['Deniz', 'Dondurma', 'Uzun günler', 'Festivaller'] },
    { sen: 'What do you love most about summer?', o: 'What does {ad} love most about summer?', s: ['The sea', 'Ice cream', 'Long days', 'Festivals'] },
  ),
  S(
    { sen: 'Plajda ne yaparsın?', o: '{ad} plajda ne yapar?', s: ['Yüzmek', 'Güneşlenmek', 'Kitap okumak', 'Gölgede uyumak'] },
    { sen: 'What do you do at the beach?', o: 'What does {ad} do at the beach?', s: ['Swim', 'Sunbathe', 'Read', 'Nap in the shade'] },
  ),
  S(
    { sen: 'Kamp yapar mısın?', o: '{ad} kampa gider mi?', s: ['Kamp aşkı', 'Bir kere denendi', 'Otel daha iyi', 'Asla'] },
    { sen: 'Do you like camping?', o: 'Does {ad} like camping?', s: ['Loves it', 'Tried it once', 'Prefers hotels', 'Never'] },
  ),
  S(
    { sen: 'Hangi lunapark aletine binersin?', o: '{ad} lunaparkta hangisine biner?', s: ['Hız treni', 'Dönme dolap', 'Çarpışan araba', 'Hiçbirine'] },
    { sen: 'Which ride would you go on?', o: 'Which ride would {ad} go on?', s: ['Roller coaster', 'Ferris wheel', 'Bumper cars', 'None'] },
  ),
  S(
    { sen: 'Hangi oyunda iyisin?', o: '{ad} hangi oyunda iyidir?', s: ['Okey', 'Satranç', 'Tavla', 'Video oyunları'] },
    { sen: 'Which game are you good at?', o: 'Which game is {ad} good at?', s: ['Rummy', 'Chess', 'Backgammon', 'Video games'] },
  ),
  S(
    { sen: 'Kaybetmeyi nasıl karşılarsın?', o: '{ad} kaybedince ne yapar?', s: ['Gülüp geçmek', 'Rövanş istemek', 'Biraz bozulmak', 'Kaybetmek yok!'] },
    { sen: 'How do you take losing?', o: 'How does {ad} take losing?', s: ['Laughs it off', 'Wants a rematch', 'Gets a bit upset', 'Never loses'] },
  ),
  S(
    { sen: 'Bir yarışmaya katılsan hangisi olurdu?', o: '{ad} hangi yarışmaya katılırdı?', s: ['Bilgi yarışması', 'Yemek yarışması', 'Şarkı yarışması', 'Survivor'] },
    { sen: 'Which show would you join?', o: 'Which show would {ad} join?', s: ['Quiz show', 'Cooking show', 'Singing show', 'Survivor'] },
  ),
  S(
    { sen: 'Hangi enstrümanı çalmak isterdin?', o: '{ad} hangi enstrümanı çalmak isterdi?', s: ['Gitar', 'Piyano', 'Keman', 'Davul'] },
    { sen: 'Which instrument would you like to play?', o: 'Which instrument would {ad} like to play?', s: ['Guitar', 'Piano', 'Violin', 'Drums'] },
  ),
  S(
    { sen: 'Şarkı söyler misin?', o: '{ad} şarkı söyler mi?', s: ['Duşta', 'Arabada', 'Herkesin önünde', 'Asla'] },
    { sen: 'Do you sing?', o: 'Does {ad} sing?', s: ['In the shower', 'In the car', 'In front of everyone', 'Never'] },
  ),
  S(
    { sen: 'Dans eder misin?', o: '{ad} dans eder mi?', s: ['Her fırsatta', 'Sadece düğünde', 'Evde tek başına', 'Asla'] },
    { sen: 'Do you dance?', o: 'Does {ad} dance?', s: ['Every chance', 'Only at weddings', 'Alone at home', 'Never'] },
  ),
  S(
    { sen: 'Hangi kitap türünü okursun?', o: '{ad} hangi tür kitap okur?', s: ['Roman', 'Kişisel gelişim', 'Bilim kurgu', 'Kitap okumaz'] },
    { sen: 'Which book genre do you read?', o: 'Which book genre does {ad} read?', s: ['Novels', 'Self-help', 'Sci-fi', "Doesn't read"] },
  ),
  S(
    { sen: 'Hangi dizi türü senin için?', o: '{ad} hangi tür diziyi sever?', s: ['Suç ve gizem', 'Komedi', 'Romantik', 'Fantastik'] },
    { sen: 'Which series genre is for you?', o: 'Which series genre does {ad} like?', s: ['Crime and mystery', 'Comedy', 'Romance', 'Fantasy'] },
  ),
  S(
    { sen: 'Animasyon filmleri sever misin?', o: '{ad} animasyon filmleri sever mi?', s: ['Çok', 'Bazılarını', 'Çocuklara göre', 'Hiç'] },
    { sen: 'Do you like animated movies?', o: 'Does {ad} like animated movies?', s: ['Loves them', 'Some', "Thinks they're for kids", 'Not at all'] },
  ),
  S(
    { sen: 'Korku filmi izlerken ne yaparsın?', o: '{ad} korku filmi izlerken ne yapar?', s: ['Sakin sakin izlemek', 'Gözleri kapatmak', 'Bağırmak', 'Hiç izlememek'] },
    { sen: 'What do you do during horror movies?', o: 'What does {ad} do during horror movies?', s: ['Watches calmly', 'Covers eyes', 'Screams', 'Never watches'] },
  ),
  S(
    { sen: 'Hangi süper kahraman olurdun?', o: '{ad} hangi süper kahraman olurdu?', s: ['Batman', 'Örümcek Adam', 'Wonder Woman', 'Demir Adam'] },
    { sen: 'Which superhero would you be?', o: 'Which superhero would {ad} be?', s: ['Batman', 'Spider-Man', 'Wonder Woman', 'Iron Man'] },
  ),
  S(
    { sen: 'Issız bir adaya ne götürürsün?', o: '{ad} ıssız bir adaya ne götürür?', s: ['Telefon', 'Kitap', 'Bıçak', 'Sevgili'] },
    { sen: 'What would you take to a desert island?', o: 'What would {ad} take to a desert island?', s: ['Phone', 'A book', 'A knife', 'Partner'] },
  ),
  S(
    { sen: 'Piyango çıksa ilk ne alırsın?', o: '{ad} piyango çıksa ilk ne alır?', s: ['Ev', 'Araba', 'Dünya turu', 'Ailesine hediye'] },
    { sen: 'What would you buy first if you won the lottery?', o: 'What would {ad} buy first after winning the lottery?', s: ['A house', 'A car', 'A world trip', 'Gifts for family'] },
  ),
  S(
    { sen: 'Hangi mesleği yapmak isterdin?', o: '{ad} hangi mesleği yapmak isterdi?', s: ['Doktor', 'Sanatçı', 'Pilot', 'Kendi işi'] },
    { sen: 'Which job would you love to do?', o: 'Which job would {ad} love to do?', s: ['Doctor', 'Artist', 'Pilot', 'Own business'] },
  ),
  S(
    { sen: 'Çocukken ne olmak isterdin?', o: '{ad} çocukken ne olmak isterdi?', s: ['Astronot', 'Öğretmen', 'Futbolcu', 'Şarkıcı'] },
    { sen: 'What did you want to be as a kid?', o: 'What did {ad} want to be as a kid?', s: ['Astronaut', 'Teacher', 'Football player', 'Singer'] },
  ),
  S(
    { sen: 'Kaç çocuk istersin?', o: '{ad} kaç çocuk ister?', s: ['Hiç', 'Bir', 'İki', 'Üç ve üstü'] },
    { sen: 'How many kids would you like?', o: 'How many kids would {ad} like?', s: ['None', 'One', 'Two', 'Three or more'] },
  ),
  S(
    { sen: 'Düğün nasıl olmalı?', o: '{ad} nasıl bir düğün ister?', s: ['Büyük düğün', 'Küçük ve samimi', 'Sadece nikâh', 'Yurt dışında'] },
    { sen: 'What kind of wedding would you want?', o: 'What kind of wedding would {ad} want?', s: ['Big wedding', 'Small and cozy', 'Just the ceremony', 'Abroad'] },
  ),
  S(
    { sen: 'Balayı nerede olmalı?', o: '{ad} balayını nerede ister?', s: ['Maldivler', 'Paris', 'Kapadokya', 'Japonya'] },
    { sen: 'Where should the honeymoon be?', o: 'Where would {ad} want the honeymoon?', s: ['Maldives', 'Paris', 'Cappadocia', 'Japan'] },
  ),
  S(
    { sen: 'Evde hangi oda senin?', o: '{ad} evde en çok hangi odada vakit geçirir?', s: ['Yatak odası', 'Salon', 'Mutfak', 'Balkon'] },
    { sen: 'Which room is yours at home?', o: 'Which room does {ad} spend most time in?', s: ['Bedroom', 'Living room', 'Kitchen', 'Balcony'] },
  ),
  S(
    { sen: 'Hayalindeki ev nasıl?', o: '{ad} nasıl bir ev hayal eder?', s: ['Bahçeli müstakil', 'Şehir manzaralı daire', 'Deniz kenarı', 'Ormanda kulübe'] },
    { sen: 'What is your dream home?', o: "What is {ad}'s dream home?", s: ['House with garden', 'City-view flat', 'By the sea', 'Cabin in the woods'] },
  ),
  S(
    { sen: 'Hangi arabayı isterdin?', o: '{ad} nasıl bir araba isterdi?', s: ['Spor araba', 'Klasik araba', 'Karavan', 'Araba istemez'] },
    { sen: 'Which car would you want?', o: 'Which car would {ad} want?', s: ['Sports car', 'Classic car', 'Camper van', 'No car'] },
  ),
  S(
    { sen: 'Ehliyet ve araba kullanımın?', o: '{ad} nasıl araba kullanır?', s: ['Çok dikkatli', 'Hızlı', 'Hiç kullanmamak', 'Navigasyonsuz kaybolmak'] },
    { sen: 'How do you drive?', o: 'How does {ad} drive?', s: ['Very carefully', 'Fast', "Doesn't drive", 'Lost without GPS'] },
  ),
  S(
    { sen: 'Yön bulmada nasılsın?', o: '{ad} yön bulmada nasıldır?', s: ['Pusula gibi', 'İdare eder', 'Hep kaybolmak', 'Hep haritaya bakmak'] },
    { sen: 'How is your sense of direction?', o: "How is {ad}'s sense of direction?", s: ['Like a compass', 'Okay', 'Always lost', 'Checks the map'] },
  ),
  S(
    { sen: 'Alışverişte nasılsın?', o: '{ad} alışverişte nasıldır?', s: ['Hızlı ve net', 'Saatlerce gezmek', 'İnternetten almak', 'Alışverişten kaçmak'] },
    { sen: 'How are you when shopping?', o: 'How is {ad} when shopping?', s: ['Quick and decisive', 'Browses for hours', 'Shops online', 'Avoids it'] },
  ),
  S(
    { sen: 'En çok neye para harcarsın?', o: '{ad} en çok neye para harcar?', s: ['Yemek', 'Kıyafet', 'Teknoloji', 'Gezi'] },
    { sen: 'What do you spend most money on?', o: 'What does {ad} spend most money on?', s: ['Food', 'Clothes', 'Tech', 'Travel'] },
  ),
  S(
    { sen: 'Hangi markete gidersin?', o: '{ad} alışverişi nereden yapar?', s: ['Mahalle bakkalı', 'Büyük market', 'Pazar', 'İnternet'] },
    { sen: 'Where do you shop for groceries?', o: 'Where does {ad} shop for groceries?', s: ['Corner shop', 'Supermarket', 'Street market', 'Online'] },
  ),
  S(
    { sen: 'Spor yapar mısın?', o: '{ad} spor yapar mı?', s: ['Her gün', 'Haftada birkaç', 'Ara sıra', 'Hiç'] },
    { sen: 'Do you work out?', o: 'Does {ad} work out?', s: ['Every day', 'A few times a week', 'Now and then', 'Never'] },
  ),
  S(
    { sen: 'Hangi sporu yapmayı seçerdin?', o: '{ad} hangi sporu yapmayı seçerdi?', s: ['Yüzme', 'Koşu', 'Yoga', 'Fitness'] },
    { sen: 'Which sport would you choose to do?', o: 'Which sport would {ad} choose to do?', s: ['Swimming', 'Running', 'Yoga', 'Gym'] },
  ),
  S(
    { sen: 'Takım tutar mısın?', o: '{ad} hangi takımı tutar?', s: ['Galatasaray', 'Fenerbahçe', 'Beşiktaş', 'Başka / Hiçbiri'] },
    { sen: 'Do you support a team?', o: 'Which team does {ad} support?', s: ['Galatasaray', 'Fenerbahçe', 'Beşiktaş', 'Other / None'] },
  ),
  S(
    { sen: 'Maç izlerken nasılsın?', o: '{ad} maç izlerken nasıldır?', s: ['Bağırıp çağırmak', 'Sakin izlemek', 'Sadece sonucu sormak', 'Hiç izlememek'] },
    { sen: 'How are you when watching a match?', o: 'How is {ad} when watching a match?', s: ['Shouts a lot', 'Watches calmly', 'Only asks the score', 'Never watches'] },
  ),
  S(
    { sen: 'Hasta olunca nasılsın?', o: '{ad} hasta olunca nasıldır?', s: ['Hiç belli etmemek', 'Hemen yatmak', 'Herkese söylemek', 'Çocuk gibi olmak'] },
    { sen: "How are you when you're sick?", o: 'How is {ad} when sick?', s: ['Never shows it', 'Goes straight to bed', 'Tells everyone', 'Acts like a kid'] },
  ),
  S(
    { sen: 'Doktora gitmeyi sever misin?', o: '{ad} doktora kolay gider mi?', s: ['Hemen', 'Mecbur kalınca', 'Kendi kendine iyileşmek', 'Asla'] },
    { sen: 'Do you go to the doctor easily?', o: 'Does {ad} go to the doctor easily?', s: ['Right away', 'Only when forced', 'Self-heals', 'Never'] },
  ),
  S(
    { sen: 'Yalnız kalınca ne yaparsın?', o: '{ad} yalnız kalınca ne yapar?', s: ['Müzik açmak', 'Birini aramak', 'Uyumak', 'Dizi izlemek'] },
    { sen: 'What do you do when alone?', o: 'What does {ad} do when alone?', s: ['Plays music', 'Calls someone', 'Sleeps', 'Watches a series'] },
  ),
  S(
    { sen: 'Stresliyken ne yaparsın?', o: '{ad} stresliyken ne yapar?', s: ['Yürüyüş', 'Yemek', 'Uyku', 'Konuşmak'] },
    { sen: 'What do you do when stressed?', o: 'What does {ad} do when stressed?', s: ['Take a walk', 'Eat', 'Sleep', 'Talk about it'] },
  ),
  S(
    { sen: 'Hangisi seni daha çok mutlu eder?', o: '{ad} için hangisi daha mutlu edici?', s: ['Güzel bir yemek', 'Uzun bir uyku', 'Bir hediye', 'Güzel bir sohbet'] },
    { sen: 'Which makes you happier?', o: 'Which makes {ad} happier?', s: ['A great meal', 'A long sleep', 'A gift', 'A good talk'] },
  ),
  S(
    { sen: 'Hangi kokuyu seversin?', o: '{ad} hangi kokuyu sever?', s: ['Yağmur sonrası toprak', 'Taze kahve', 'Yeni çıkmış ekmek', 'Çiçek'] },
    { sen: 'Which smell do you love?', o: 'Which smell does {ad} love?', s: ['Rain on soil', 'Fresh coffee', 'Fresh bread', 'Flowers'] },
  ),
  S(
    { sen: 'Parfüm tercihin?', o: '{ad} nasıl parfüm sever?', s: ['Tatlı', 'Ferah', 'Odunsu', 'Parfüm sıkmaz'] },
    { sen: 'What kind of perfume do you like?', o: 'What kind of perfume does {ad} like?', s: ['Sweet', 'Fresh', 'Woody', 'No perfume'] },
  ),
  S(
    { sen: 'Saçınla ilgili en büyük derdin?', o: '{ad} saçıyla ilgili en çok neyden şikâyet eder?', s: ['Kabarması', 'Dökülmesi', 'Çabuk yağlanması', 'Hiçbiri'] },
    { sen: 'What is your biggest hair problem?', o: 'What does {ad} complain about most with hair?', s: ['Frizz', 'Hair loss', 'Gets oily', 'None'] },
  ),
  S(
    { sen: 'Hangi takıyı takarsın?', o: '{ad} en çok hangi aksesuarı kullanır?', s: ['Kolye', 'Yüzük', 'Saat', 'Hiçbiri'] },
    { sen: 'Which accessory do you wear most?', o: 'Which accessory does {ad} wear most?', s: ['Necklace', 'Ring', 'Watch', 'None'] },
  ),
  S(
    { sen: 'Güne nasıl başlarsın?', o: '{ad} güne nasıl başlar?', s: ['Enerjik', 'Huysuz', 'Kahve olmadan konuşmak yok', 'Yarı uykulu'] },
    { sen: 'How do you start your day?', o: 'How does {ad} start the day?', s: ['Energetic', 'Grumpy', 'No talking before coffee', 'Half asleep'] },
  ),
  S(
    { sen: 'En verimli saatin hangisi?', o: '{ad} en verimli hangi saatte çalışır?', s: ['Sabah erken', 'Öğleden sonra', 'Akşam', 'Gece yarısı'] },
    { sen: 'When are you most productive?', o: 'When is {ad} most productive?', s: ['Early morning', 'Afternoon', 'Evening', 'Midnight'] },
  ),
  S(
    { sen: 'Ders ya da işte nasılsın?', o: '{ad} ders ya da işte nasıldır?', s: ['Hep planlı', 'Son dakikacı', 'Hızlı ama dağınık', 'Yavaş ama sağlam'] },
    { sen: 'How are you with study or work?', o: 'How is {ad} with study or work?', s: ['Always planned', 'Last-minute', 'Fast but messy', 'Slow but solid'] },
  ),
  S(
    { sen: 'Mesajlara ne kadar hızlı dönersin?', o: '{ad} mesajlara ne kadar hızlı döner?', s: ['Anında', 'Birkaç dakikada', 'Saatler sonra', 'Görüp unutmak'] },
    { sen: 'How fast do you reply to messages?', o: 'How fast does {ad} reply to messages?', s: ['Instantly', 'In a few minutes', 'Hours later', 'Reads and forgets'] },
  ),
  S(
    { sen: 'Telefonda mı konuşmayı seversin mesajla mı?', o: '{ad} nasıl iletişim kurmayı sever?', s: ['Sesli arama', 'Görüntülü arama', 'Mesaj', 'Yüz yüze'] },
    { sen: 'Do you prefer calls or texts?', o: 'How does {ad} prefer to communicate?', s: ['Voice call', 'Video call', 'Text', 'Face to face'] },
  ),
  S(
    { sen: 'En uzun görüntülü görüşmen ne kadar sürdü?', o: '{ad} ile en uzun görüntülü görüşme ne kadar sürdü?', s: ['1 saatten az', '1-3 saat', '3-6 saat', 'Uyuyana kadar'] },
    { sen: 'How long was your longest video call?', o: 'How long was the longest video call with {ad}?', s: ['Under 1 hour', '1-3 hours', '3-6 hours', 'Until we fell asleep'] },
  ),
  S(
    { sen: 'Uzakken en çok ne zaman özlersin?', o: '{ad} uzakken en çok ne zaman özler?', s: ['Sabah uyanınca', 'Yemekte', 'Gece yatarken', 'Güzel bir şey görünce'] },
    { sen: 'When do you miss your partner most?', o: 'When does {ad} miss you most?', s: ['When waking up', 'At meals', 'At bedtime', 'When seeing something nice'] },
  ),
  S(
    { sen: 'Uzak mesafede seni en çok ne üzer?', o: 'Uzak mesafede {ad} en çok neye üzülür?', s: ['Sarılamamak', 'Saat farkı', 'Özel günleri ayrı geçirmek', 'Yol masrafları'] },
    { sen: "What's hardest about long distance for you?", o: "What's hardest about long distance for {ad}?", s: ['Not hugging', 'Time difference', 'Apart on special days', 'Travel costs'] },
  ),
  S(
    { sen: 'Bir sonraki buluşmada ilk ne yapmak istersin?', o: '{ad} bir sonraki buluşmada ilk ne yapmak ister?', s: ['Sarılmak', 'Yemeğe gitmek', 'Gezmek', 'Sadece yan yana oturmak'] },
    { sen: 'What do you want to do first when you meet?', o: 'What does {ad} want to do first when you meet?', s: ['Hug', 'Go eat', 'Go explore', 'Just sit together'] },
  ),
  S(
    { sen: 'Birlikte hangi şehre gitmek istersin?', o: '{ad} birlikte hangi şehre gitmek ister?', s: ['İstanbul', 'Paris', 'Roma', 'Seul'] },
    { sen: 'Which city would you visit together?', o: 'Which city would {ad} visit together?', s: ['Istanbul', 'Paris', 'Rome', 'Seoul'] },
  ),
  S(
    { sen: 'Birlikte hangi hayvanı sahiplenmek istersin?', o: '{ad} birlikte hangi hayvanı sahiplenmek ister?', s: ['Kedi', 'Köpek', 'Tavşan', 'Balık'] },
    { sen: 'Which pet would you adopt together?', o: 'Which pet would {ad} adopt together?', s: ['Cat', 'Dog', 'Rabbit', 'Fish'] },
  ),
  S(
    { sen: 'İlişkide en önemli şey ne?', o: '{ad} için ilişkide en önemli şey ne?', s: ['Güven', 'Eğlence', 'Saygı', 'İletişim'] },
    { sen: 'What matters most in a relationship?', o: 'What matters most to {ad} in a relationship?', s: ['Trust', 'Fun', 'Respect', 'Communication'] },
  ),
  S(
    { sen: 'Hangi sevgi sözcüğünü seversin?', o: '{ad} hangi hitabı sever?', s: ['Aşkım', 'Canım', 'Bebeğim', 'Adıyla'] },
    { sen: 'Which pet name do you like?', o: 'Which pet name does {ad} like?', s: ['Love', 'Darling', 'Baby', 'Just my name'] },
  ),
  S(
    { sen: 'Kıskanç mısın?', o: '{ad} kıskanç mıdır?', s: ['Hiç', 'Biraz', 'Belli etmeden', 'Çok'] },
    { sen: 'Are you jealous?', o: 'Is {ad} jealous?', s: ['Not at all', 'A little', 'Hides it', 'Very'] },
  ),
  S(
    { sen: 'Romantik misin?', o: '{ad} ne kadar romantik?', s: ['Film gibi', 'Ara sıra', 'Kendi tarzında', 'Pek değil'] },
    { sen: 'How romantic are you?', o: 'How romantic is {ad}?', s: ['Movie-level', 'Sometimes', 'In their own way', 'Not really'] },
  ),
  S(
    { sen: 'Birlikte en çok ne yapmayı seversin?', o: '{ad} birlikte en çok ne yapmayı sever?', s: ['Film izlemek', 'Oyun oynamak', 'Saatlerce konuşmak', 'Yemek yemek'] },
    { sen: "What do you love doing together most?", o: "What does {ad} love doing together most?", s: ['Watching movies', 'Playing games', 'Talking for hours', 'Eating together'] },
  ),
  S(
    { sen: 'Hangi hediyeyi asla istemezsin?', o: '{ad} hangi hediyeyi asla istemez?', s: ['Çorap', 'Kitap', 'Kupa', 'Hediye çeki'] },
    { sen: 'Which gift would you never want?', o: 'Which gift would {ad} never want?', s: ['Socks', 'A book', 'A mug', 'A gift card'] },
  ),
  S(
    { sen: 'Mektup yazar mısın?', o: '{ad} el yazısıyla mektup yazar mı?', s: ['Sık sık', 'Özel günlerde', 'Bir kere', 'Hiç'] },
    { sen: 'Do you write letters?', o: 'Does {ad} write handwritten letters?', s: ['Often', 'On special days', 'Once', 'Never'] },
  ),
  S(
    { sen: 'Hangi anını tekrar yaşamak isterdin?', o: '{ad} hangi anı tekrar yaşamak isterdi?', s: ['İlk tanışma', 'İlk buluşma', 'İlk tatil', 'Son buluşma'] },
    { sen: 'Which moment would you relive?', o: 'Which moment would {ad} relive?', s: ['First meeting', 'First date', 'First trip', 'Last meeting'] },
  ),
  S(
    { sen: 'Fotoğraf çekilmeyi sever misin?', o: '{ad} fotoğraf çekilmeyi sever mi?', s: ['Her zaman', 'Sadece iyi açıdan', 'Utana sıkıla', 'Asla'] },
    { sen: 'Do you like being photographed?', o: 'Does {ad} like being photographed?', s: ['Loves it', 'Only good angles', 'Gets shy', 'Runs away'] },
  ),
  S(
    { sen: 'Selfie mi manzara mı?', o: '{ad} daha çok ne çeker?', s: ['Selfie', 'Manzara', 'Yemek', 'Sevgili'] },
    { sen: 'Selfies or scenery?', o: 'What does {ad} photograph most?', s: ['Selfies', 'Scenery', 'Food', 'Partner'] },
  ),
  S(
    { sen: 'Hangi emojiyi en çok kullanırsın?', o: '{ad} en çok hangi emojiyi kullanır?', s: ['😂', '❤️', '🥺', '😊'] },
    { sen: 'Which emoji do you use most?', o: 'Which emoji does {ad} use most?', s: ['😂', '❤️', '🥺', '😊'] },
  ),
  S(
    { sen: 'Hangi gezegende yaşamak isterdin?', o: '{ad} hangi gezegende yaşamak isterdi?', s: ['Mars', 'Ay', 'Satürn', 'Dünya yeter'] },
    { sen: 'Which planet would you live on?', o: 'Which planet would {ad} live on?', s: ['Mars', 'The Moon', 'Saturn', 'Earth is fine'] },
  ),
  S(
    { sen: 'Zamanda yolculuk yapsan nereye giderdin?', o: '{ad} zamanda yolculuk yapsa nereye giderdi?', s: ['Geçmişe', 'Geleceğe', 'Kendi çocukluğuna', 'Hiçbir yere'] },
    { sen: 'If you could time travel, where would you go?', o: 'If {ad} could time travel, where would they go?', s: ['The past', 'The future', 'Own childhood', 'Nowhere'] },
  ),
  S(
    { sen: 'Görünmez olsan ilk ne yapardın?', o: '{ad} görünmez olsa ilk ne yapardı?', s: ['Şaka yapmak', 'Gizli yerleri gezmek', 'Bedava yemek', 'Uyumak'] },
    { sen: 'What would you do first if invisible?', o: 'What would {ad} do first if invisible?', s: ['Pull pranks', 'Explore secret places', 'Free food', 'Sleep'] },
  ),
  S(
    { sen: 'Hayvanlarla konuşabilsen kime sorardın?', o: '{ad} hayvanlarla konuşabilse ilk kime sorardı?', s: ['Kedilere', 'Köpeklere', 'Kuşlara', 'Balıklara'] },
    { sen: 'If you could talk to animals, who first?', o: 'If {ad} could talk to animals, who first?', s: ['Cats', 'Dogs', 'Birds', 'Fish'] },
  ),
  S(
    { sen: 'Bir gün başka biri olsan kim olurdun?', o: '{ad} bir gün başka biri olsa kim olurdu?', s: ['Ünlü bir şarkıcı', 'Bir sporcu', 'Bir başkan', 'Sevgili'] },
    { sen: 'If you could be someone else for a day?', o: 'If {ad} could be someone else for a day?', s: ['A famous singer', 'An athlete', 'A president', 'Partner'] },
  ),
  S(
    { sen: 'Zombi kıyametinde ne olurdun?', o: '{ad} zombi kıyametinde ne olurdu?', s: ['Lider', 'Saklanan', 'İlk giden', 'Zombilerle dost'] },
    { sen: 'What would you be in a zombie apocalypse?', o: 'What would {ad} be in a zombie apocalypse?', s: ['The leader', 'The hider', 'First to go', 'Friends with zombies'] },
  ),
  S(
    { sen: 'Ünlü olsan neyle ünlü olurdun?', o: '{ad} ünlü olsa neyle ünlü olurdu?', s: ['Müzik', 'Oyunculuk', 'İnternet', 'Bilim'] },
    { sen: 'If you were famous, what for?', o: 'If {ad} were famous, what for?', s: ['Music', 'Acting', 'Internet', 'Science'] },
  ),
];
