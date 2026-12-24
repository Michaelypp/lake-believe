// The photographs. Each of them was found by a machine that walked all over the village at every hour of the day, and then
// chosen by eye. One: you see at once where that is. Two: you have to look. Three: a wall, a tree, and the light on it.
const LISTS = [
  `vyHd29Y8wkV waB5zK5TYuK wuLw284EBXj rOot21J8bau JCubyu-U10k sAz8y8tU2oq w0K4y9Yo0k3 Fysey30oD6J vSOf281E9jh
   huymxReDDvo Cqqhy2zD-0N wkUU6v_ngaq qSv6211UCuV wOElym9ncEb HUrsy2-TyCF tGRn5sq7kb9 ywrky22U5ir vSDj284n_wh
   rOpUy1H8yEy wEPP33VEEb- JsqXy2-nD58 HgBL2b_UdGe AIqGy2eocp2 tcET2sx7z9Y zsQRBjwTtrs Bko-y2l8mWO wkIN2bWUswz
   sAubyl0ojCc AovLy337tS9 wuK4ybXof51 vyShBc9TxtP rusM21sUGTI FIpE22N7SnQ AoDQy3NTfrO vSQ-4057gL- y2t0y9YTPgS
   vSB5zI37pH8 jcCNy0UTWYV waMPybTUwUS A4Cgybbnv6C pCrc2187XJi wuFVyrWnVB3 rYxby0xECJO CgCNy3b8d0i vSvU285TLPX
   ziBL2bS7Wru yQw0ybcoa-u uMtGyb_U250 wEECybXn-Pl twrsy12oDhM zWxjybBEiu8 sUBTy887CJS wuHd283oq56 way5y8jUajz
   xUyuy837uLK uiCx288nKd4 xKBTybXTC5j A4yTybCU6_4`,
  `piBL2bC8e4A g4CoxQi7Typ omB_y8w7vLF HUwOyuKTQHg aWpE1R2Dyjm yQGiyuOTnFw o-Q-40UnQ8y I-yLyaToe7P uMuby8ITzRK
   wuFVyq_ow7U cYpE1RgDWDu jcCgybWTp3m w0IN2a1TXwK m0Tk6METgcE KymV22PEKts cOqXxQ_U3Jp wEz02be7YCw sKn1y1X8aph
   JWDYy3Xo3MH x6O6y69ok6H eGr-1Qb7Crq q4wOyuh8jMk gSFg1Qdo140 z8pMy2c7Kpt x6TJ6vQnvuN BEz029KEg6z d6wxxQdDlTp
   twBTyaRTXzM uWN420GTAfl HgyD2aQDJGY aiv61QZDG_B A4sUy2-DzVg tGPXzw-UA9b MKCoyb9npNo wOvDy8Tonaw j-yTy9STN7u
   IGvmyb0n-u6 qIN-y1dnw8U i6r-23lDfDO rOz029cnZyM Imz8ybHnUoh dUz8xR3EbwV L0ot22Soq06 t-KcysT7UpV veymya_8jNN
   cEsexQCTxzQ BEOvy2UnA9p muCNy0JDDh9 JWsUy37DZVe zCBL29cUkfR uipny2RTPaw mkyuy99npxe hupE1Sj7HUM zCz8y8HnUfS
   QurB1T3oiOI cYtGxRuE0YE jGEKy0387ya ram721MUe1x v4F7ysa84Hc gyot1ScnvyQ D-z8y8SnNXd tQwh2avo8bk hOEdy04oaT-
   GOt92tDTJ0j DGB_ybdTTq1 k8y5y15o24V KSC82b98doa y-rky17nwk1 lSz02a_nvv3 zCD2y0w8pME f8pUxRXnyUF loB_yn-8wiF
   Hqvv29STZvI u8ye2bX7GFI uiIN2t1UcKZ EWuJ22R8bMY sgrky1HTu20 dUxR1Q5DQaM uCFNy9qUjdA BEuZy2OTBeQ pCvU20-8CbP
   IcxR280Tnqw sUFF29g8cpu C6ymyaPU5Me ngv621Pob6l cuyuxQbTtfs AIrB2aXU2GU q4BL295nYEQ hkthxTKnDe2 u8nPy21E9Rm
   DwxAy0Woceu pMyLyanEyIu EiET200Epp3 ywrB233EnBj Fewxy0-TswK nqwWy1Y7C7S nUDry3Q7Xwj vICW29SEh3R ECuAy3PnSCV
   owxZy1UU3jM Dwusy1q7get rEEu207EmjK DQyuyaVTjMt ngsUy1QDZfi vIBL2d0Dz9V DcBL281nVKq ycpvy2_8ba4 kWC828VDwZ0
   Hqz8y9ADXRy ywyuybm8q3C uCye29PEoFA pCkPxRB8aOc BEBL2av7PiQ tmvU28VDBkU ycuAyb3UmrF y2Dj2ve8sM1 u8vDy9LDvE2
   D-yTy9SDJhX raBL28iEe-- twp6y1WU0UX DGvDy35Ei-u usxR28BDVY1 xUv62aiEgHR sqvDya6Urd9 tmDzysWo0Er vywOy9-7VIN
   xKx32bto2JM A4xAy2MDcXW xgymy9NDDq4 t-rky1Wn-pH vyvv2ato5o- x6CgyaYnR3s u8sDy9VE4ZZ xKwOyabEo-9 tmxjy9KDYZZ`,
  `FeCW20DEbMY DwFVy32UEtJ nqv62137es1 Hgpny2R7LAa ecTkccITc76 QYwOxSKEdR9 gSDQxQJEvTd wuuk2aWEcH2 ksr3y1bnOCz
   PeDYxTwUjP2 qoMqy1znVyp GukHxSC8j8g uWDj2sQnIhC NwymxSV8pJx psOUy0Yo3Hw Ayltye9nQYE f8wxxTLDuap cELw1Qm7d0I
   HKiKxSqTSnK bywOxQwnzVG MqwWy2sEo84 pMU66guTRsE CAmw22qn_EZ g4xIxRa8oFB PevmxSTUi8C ngRn4sOTTtj F4tpy21Ekim
   NcFNxTqEBSB asyuxR7Ef7J QEyD1STDIat fMGHxQm7FsM ywll2e6nTEw jQOMy51Ec8Y LOsn230D-eW aMDaxQQnHJh RACW1Tc7Mdl
   a8s6xRxDyHB qyCW23d83TW n6NJy127Q7q EWOvy2-7VrJ mYqGy1boeT9 LOymyaWDgy3 ruS0C8z7DOA HAFNy34DPgg b4qXxR3EgGU
   DQkY1St8efb ewFoxQo87ye RgElxTgTBQk a8mMxRrDw7a GuqP2307DlF ewxR1RbEFv9 uMUDCsbTXRZ LuDzy3eDwXB ewvmxRlUHy4
   RUsvxTanxRM jwG220_Ut7o CKNt22Y7XHP hEBTy8fU3ik P4ye1SZDS4h tmkHxRW8zQ5 fWUmHke7uQW cOxbxRdnMZX ymPGzKOorut
   D-wOy1HE24l mYGiy0cDLoy Esmny2uoeFb Oix31SJnzHu fsty1SC7uPp eGLExQ77vwM QOpnxSWDBWg v46viC7Tvd3 ywjExS4nJMI
   GaxAyaEUbvt Bai_1Sc8HPA PoocxSV86Ix JCwxyaCo3CG cklSxRFnGyZ G0nH22Z7D9b yQhYye5TXxy Pyt0xTaTqnS B0Ncy2W7vp8
   EsqXyaOn-RV dUmfxRY7GWa CgnPy2vDmqG tmilxS0Uv3p M6pUy2LTGHs zCnyy2b7m71 F4jo1Sq8iT1 JCi4xSrUaHo BEkqxSaoiYh`,
].map((s) => s.trim().split(/\s+/));
/** Monday is easy, Sunday is not */
const WEEK = [0, 0, 1, 1, 1, 2, 2], mod = (a, n) => ((a % n) + n) % n;
/** the one everybody gets on this day: 1 is the first */
export function spotOf(day) {
  const n = day - 1, d = mod(n, 7), week = Math.floor(n / 7), k = WEEK[d], l = LISTS[k], before = WEEK.slice(0, d).filter((q) => q === k).length, each = WEEK.filter((q) => q === k).length;
  return l[mod(week * each + before, l.length)];
}
/** another one that you haven't seen, and the more of them you have found, the harder it may be */
export function loose(seen, n, dice = Math.random) { const from = LISTS[Math.floor(dice() * (n < 3 ? 1 : n < 7 ? 2 : 3))], fresh = from.filter((c) => !seen.includes(c)), l = fresh.length ? fresh : from; return l[Math.floor(dice() * l.length)]; }
export const ALL = LISTS;
