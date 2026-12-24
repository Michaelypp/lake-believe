// The photographs. Each of them was found by a machine that walked all over the village at every hour of the day, and then
// chosen by eye. One: you see at once where that is. Two: you have to look. Three: a wall, a tree, and the light on it.
const LISTS = [
  `vyHd29Y8wkV waB5zK5TYuK wuLw284EBXj jcCNy0UTWYV wkUU6v_ngaq A4Cgybbnv6C zsQRBjwTtrs wOElym9ncEb sUBTy887CJS
   tGRn5sq7kb9 HgBL2b_UdGe wuK4ybXof51 vyShBc9TxtP ziBL2bS7Wru w0K4y9Yo0k3 tcET2sx7z9Y CgCNy3b8d0i wEPP33VEEb-
   xKBTybXTC5j vSOf281E9jh AoDQy3NTfrO uiCx288nKd4 wkIN2bWUswz wEECybXn-Pl vSDj284n_wh vSB5zI37pH8 vSQ-4057gL-
   wuHd283oq56 waMPybTUwUS wuFVyrWnVB3`,
  `piBL2bC8e4A g4CoxQi7Typ omB_y8w7vLF x6O6y69ok6H IQFF20281_o q4BL295nYEQ DGB_ybdTTq1 o-Q-40UnQ8y KSFg23MnVzb
   tcDzytC7zI- HqN-y2WnE9i hOEdy04oaT- vICW29SEh3R JMDay3hTi65 qyQ3zsHTTq8 jcCgybWTp3m yQGiyuOTnFw m0Tk6METgcE
   MKCoyb9npNo muCNy0JDDh9 y2Dj2ve8sM1 qIN-y1dnw8U JWDYy3Xo3MH o2C8299ohju wuFVyq_ow7U jGEKy0387ya FICW23j8m3o
   uiIN2t1UcKZ twBTyaRTXzM FIEdys5TMej rEEu207EmjK KSC82b98doa tGPXzw-UA9b BEBL2av7PiQ gSFg1Qdo140 x6TJ6vQnvuN
   GYB_yq-DQAK vIBL2d0Dz9V uWN420GTAfl OMCoxT9Ttyb w0IN2a1TXwK huCx1QXnY_K A4F7y3SDWjy BEOvy2UnA9p nUDry3Q7Xwj
   zCBL29cUkfR wkDzyb5TVYQ xAOf23Cnvmu kWC828VDwZ0 DcBL281nVKq raBL28iEe-- t-KcysT7UpV veF7ybhUxCS loB_yn-8wiF
   uCFNy9qUjdA EiET200Epp3 rEBL298osmK x6CgyaYnR3s BkB_ybREq7U yGEKyvc8nnS twCgy8-819K qSG2291TM7S zCD2y0w8pME
   v4F7ysa84Hc sUFF29g8cpu tmDzysWo0Er`,
  `FeCW20DEbMY DwFVy32UEtJ boUeHglnyM0 qoMqy1znVyp PeDYxTwUjP2 uWDj2sQnIhC RqUmIHDntUx sKOny1EUbvB b4BL1Q7Dou8
   qyCW23d83TW pMU66guTRsE RACW1Tc7Mdl aMDaxQQnHJh PITRHbLn-lA n6NJy127Q7q CKNt22Y7XHP ckEKxQGTB43 piUmCDOEiZ5
   IGPGzP6DBtq jQOMy51Ec8Y HAFNy34DPgg fMGHxQm7FsM psOUy0Yo3Hw PeHd1TyTkkr aCET1QAECQW EWOvy2-7VrJ ruUmBAoTEju
   QuIN2fCEa1o gSDQxQJEvTd FeS94Hlnc9e fWUmHke7uQW jwG220_Ut7o BuQc3HfnzLO ecTkccITc76 NcFNxTqEBSB cYDj1QODDeN
   cELw1Qm7d0I ymPGzKOorut LuDzy3eDwXB y2Cx28KnrMt cEBCxQeDtuu B0Ncy2W7vp8 caGixQInD3K RUHtxTsTZOA uMUDCsbTXRZ
   byNt1Qd7CXE DwS0BvjnPq- dKJa2clTtnX ruS0C8z7DOA RgElxTgTBQk hEBTy8fU3ik lyOny11nDtV g4K-ycc7vVu mYGiy0cDLoy
   ewFoxQo87ye ngRn4sOTTtj eGLExQ77vwM`,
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
