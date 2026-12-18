/**
 * Najpopularniejsze hasła (z publicznych zestawień wycieków, w tym polskich) — porównywane bez wielkości liter.
 * Hasła krótsze niż 10 znaków i tak odpada polityka długości; lista łapie głównie dłuższe „klawiaturowe” i słownikowe.
 */
const LISTA = `
123456 123456789 12345678 12345 1234567 1234567890 0123456789 0987654321 9876543210 1111111111 0000000000
1234512345 1122334455 1212121212 1231231231 1234554321 1q2w3e4r5t 1q2w3e4r5t6y 1q2w3e4r 1qaz2wsx3edc 1qazxsw2
q1w2e3r4t5 q1w2e3r4t5y6 qwerty qwerty123 qwerty1234 qwertyuiop qwertyuiop1 qwertyuiop123 qwertyui qwerty12345
asdfghjkl asdfghjkl1 asdfghjkl123 zxcvbnm zxcvbnm123 zxcvbnmasdf qazwsxedc qazwsxedcrfv qazwsxedc123 zaq12wsx
zaq1zaq1 zaq12wsxcde zaq1@wsx zaq1xsw2cde3 1qaz@wsx3edc xsw23edc !qaz2wsx qwer1234 asdf1234 zxcv1234 abcd1234
password password1 password12 password123 password1234 passw0rd p@ssw0rd p@ssword passwort password!
iloveyou iloveyou1 iloveyou123 letmein letmein123 welcome welcome1 welcome123 admin admin123 admin1234
administrator administrator1 rootroot superman superman1 batman batman123 starwars starwars1 football
football1 football123 baseball baseball1 basketball basketball1 princess princess1 sunshine sunshine1
monkey monkey123 dragon dragon123 master master123 shadow shadow123 michael michael1 jennifer trustno1
whatever whatever1 freedom freedom1 computer computer1 internet internet1 secret secret123 changeme
changeme123 hello123 hellohello helloworld helloworld1 abc123 abc12345 abcdef abcdefgh abcdefghij
abcdefghijk aaaaaaaaaa aaaaaaaa1 qqqqqqqqqq zzzzzzzzzz 1q1q1q1q1q a1b2c3d4e5 a1234567890 test12345 test123456
testtest testtest1 lollollol samsung samsung123 google google123 youtube facebook facebook1 instagram
minecraft minecraft1 minecraft123 pokemon pokemon123 liverpool chelsea arsenal barcelona realmadrid
haslo haslo1 haslo12 haslo123 haslo1234 haslo12345 haslo123456 haslohaslo maslo123 tajnehaslo1 mojehaslo
mojehaslo1 mojehaslo123 nowehaslo nowehaslo1 nowehaslo123 trudnehaslo bezpiecznehaslo polska polska1
polska12 polska123 polska1234 polska2020 polskapolska kochamcie kochamcie1 kochamcie123 kocham kocham1
kocham123 kochamje kochamgo misiaczek misiaczek1 kotek kotek123 kotki123 piesek piesek123 myszka myszka1
myszka123 skarbie skarbie1 slonko slonko1 sloneczko sloneczko1 kasia123 tomek123 marcin123 michal123
mateusz123 agnieszka agnieszka1 justyna123 karolina karolina1 monika123 magdalena aleksandra katarzyna
krzysztof bartek123 lukasz123 piotrek123 kacper123 dominika1 zuzanna123 legia legia1916 legiawarszawa
lechpoznan wislakrakow cracovia1906 widzew1910 lewandowski robertlewandowski warszawa warszawa1 krakow
krakow123 gdansk123 wroclaw123 poznan123 lodz12345 qwertyuiopasdfghjkl dupa dupa123 dupadupa dupa1234
zaq123wsx siemanko siema123 czesc123 jeden2trzy jedendwatrzy
zaq1@WSX qazxswedc 147258369 159753 1597534862 7894561230 1478963 147852369 987654321 963852741 741852963
11111111 00000000 88888888 66666666 99999999 12341234 43214321 123321123 123qweasd 123qweasdzxc qweasdzxc
qweasd123 1234qwer 1234qwerty 12345qwert 123456qwerty qwerty123456 qwerty1 123abc 123abc123 abc123abc
gymgymgym silownia silownia1 silownia123 trening trening1 trening123 tanq tanq123 tanqtanq siłownia
`;

export const HASLA_POPULARNE: ReadonlySet<string> = new Set(
  LISTA.split(/\s+/)
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean),
);

export const czyPopularne = (haslo: string) => HASLA_POPULARNE.has(haslo.trim().toLowerCase());
