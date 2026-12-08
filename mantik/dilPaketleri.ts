// Deneme paketi (P-138): 30 sık kullanılan Rusça kelime. Kart akışını, telefonun sesini ve
// vurguyu denemek için. Asıl ilk paket (300–400 kelime) Claude'dan yapıştırılarak gelir.
// Biçim: `mantik/dil.ts` → paketOku. Vurgu ünlünün ardındaki U+0301 işaretiyle.

export const DENEME_PAKETI_ADI = 'Deneme · 30 kelime';

export const DENEME_PAKETI = `#rites-dil ru | ${DENEME_PAKETI_ADI}
я | ben | zamir | | Я до́ма. | Ben evdeyim.
ты | sen | zamir | | Ты зна́ешь? | Biliyor musun?
он | o (eril) | zamir | | Он мой брат. | O benim erkek kardeşim.
она́ | o (dişil) | zamir | | Она́ врач. | O doktor (kadın).
да | evet | ifade | | Да, коне́чно. | Evet, tabii.
нет | hayır; yok | ifade | | Нет, спаси́бо. | Hayır, teşekkürler.
спаси́бо | teşekkürler | ifade | | Большо́е спаси́бо! | Çok teşekkürler!
пожа́луйста | lütfen; rica ederim | ifade | | Ко́фе, пожа́луйста. | Kahve, lütfen.
здра́вствуйте | merhaba (resmî) | ifade | | Здра́вствуйте! Меня́ зову́т Бехна́н. | Merhaba! Benim adım Behnan.
где | nerede | zarf | | Где метро́? | Metro nerede?
дом | ev | isim | e | Мой дом большо́й. | Evim büyük.
вода́ | su | isim | d | Я пью во́ду. | Su içiyorum. | "su"yu içmek: во́ду (vurgu kayar)
молоко́ | süt | isim | n | Молоко́ холо́дное. | Süt soğuk.
хлеб | ekmek | isim | e | Хлеб о́чень вку́сный. | Ekmek çok lezzetli.
челове́к | insan, kişi | isim | e | Он хоро́ший челове́к. | O iyi bir insan.
вре́мя | zaman, vakit | isim | n | У меня́ нет вре́мени. | Vaktim yok. | -мя ile biten nötr isim
день | gün | isim | e | Хоро́ший день! | Güzel bir gün!
рабо́та | iş | isim | d | Рабо́та начина́ется в де́вять. | İş dokuzda başlıyor.
друг | arkadaş | isim | e | Он мой ста́рый друг. | O benim eski arkadaşım.
го́род | şehir | isim | e | Москва́ — большо́й го́род. | Moskova büyük bir şehir.
быть | olmak | fiil | | За́втра я бу́ду до́ма. | Yarın evde olacağım. | şimdiki zamanda çoğu zaman söylenmez: Я до́ма.
знать | bilmek | fiil | | Я не зна́ю. | Bilmiyorum.
хоте́ть | istemek | fiil | | Я хочу́ пить. | İçmek istiyorum (susadım).
говори́ть | konuşmak, söylemek | fiil | | Вы говори́те по-ру́сски? | Rusça konuşuyor musunuz? | tamamlanmış: сказа́ть
де́лать | yapmak | fiil | | Что ты де́лаешь? | Ne yapıyorsun? | tamamlanmış: сде́лать
идти́ | gitmek (yürüyerek) | fiil | | Я иду́ домо́й. | Eve gidiyorum. | tamamlanmış: пойти́
чита́ть | okumak | fiil | | Я чита́ю кни́гу. | Bir kitap okuyorum. | tamamlanmış: прочита́ть
хоро́ший | iyi | sıfat | | Э́то хоро́ший фильм. | Bu iyi bir film. | хоро́шая (d), хоро́шее (n)
большо́й | büyük | sıfat | | У нас большо́й дом. | Büyük bir evimiz var. | больша́я (d), большо́е (n)
но́вый | yeni | sıfat | | Э́то но́вая маши́на. | Bu yeni bir araba. | но́вая (d), но́вое (n)
`;
