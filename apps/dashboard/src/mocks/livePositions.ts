// Mock data. Read it only through src/lib/data, never from a page or component.
import type { LivePlace, LivePositionRecord } from '@/types/live';

/*
 * Sample positions of the people on duty at 14:10, until the staff app sends real ones. They
 * agree with staff.ts: at their customer's site, on the way to it, or free. Coordinates are made
 * up within each area. The trips follow real roads (OpenStreetMap data, routed with OSRM).
 */
export const livePositions: LivePositionRecord[] = [
  { staffId: 'stf-01', point: { lat: 17.5418, lng: 78.4795 }, seenAt: '14:10' },
  { staffId: 'stf-02', point: { lat: 17.4252, lng: 78.4462 }, seenAt: '14:10' },
  { staffId: 'stf-03', point: { lat: 17.4861, lng: 78.4102 }, seenAt: '14:10' },
  {
    staffId: 'stf-04',
    point: null,
    seenAt: '14:10',
    trip: {
      minutes: 39,
      done: 0.48,
      route:
        '_i_jB}g`~MdA`@f@_AdAiBjByDvEfCtBjALKEAiI{EOIsCuAg@SJU~@`@tJzE`CzAxDtBNH|HlERLh@Z~CfBbDzA|An@pAd@zBf@fGlAd@HtCd@bDh@r@JjANTF`AXVHzAf@xBt@VJrAf@p@TKXMXx@Zf@PlDrAlA^dA\\FBxBt@r@LL@j@HhBHpHVP@l@@yAxHo@rCGVa@`BQr@CJETCFGXo@nCQv@Sz@ERUdAk@xBCNa@bB[tAGVCH?BYhAAjA@tADtG@JHdA?RBpBBhABnD@xB@pC?r@DtA@R?N@XFpB@r@BhBBtD@FDrADrA?xAFxCJpF`@jJDnB@v@@b@Bz@?N?BB|@FrADrADzABxATvGHlC@`@DpBDvAFbBBt@LnFDfA?FDlABfARC|AQXD~C]RC@J?h@Ql@aA|CGPs@bCM^m@rBOf@Un@yCdKa@pAILOLODI@S@UCMAWEO?YL_@j@MPW`@SZM^KXELg@zAa@lAg@dAk@v@GJa@t@W\\s@hAYb@MRgAbBKRU^S\\MRKNSXq@hAg@~@o@r@{@v@iBpAu@h@i@`@QLSVOZIXW`AUx@Wr@k@pAMXYt@Wx@EJq@jBEP_@dAM`@Ul@Ur@Wh@U\\URUPKFe@VULURYXQZEFSf@Sd@Wx@ELK\\ITM\\K\\_@tAOh@Qj@Qp@IVe@jBCLCNCPAB?TAZ@X@V@t@?ZEd@AF?DG^CFQl@ABGLCHKNKPe@j@SRCBC@UXk@`AINU`@m@dAGHXPf@Zl@^vA~@LFd@\\v@d@LHJFDHVr@Nr@N`@HNJHb@Xl@^DNGREHGHOXk@`Ag@bAdAt@dElCbDrBxBpATRPZBZB^@n@BhADbBHvAB~@DjBFbABXHJFDJDN@L?XAv@AXC`@Ap@E`@AB?d@A@?pACtAMn@A\\EpEaAd@EZBd@RHFh@`@xBfBPN~@t@\\ZtAlAVRNNTL\\NpAn@p@XjA^VPrA`AfAl@HFTRTPh@bAX\\TLZFp@B|AD|ATb@P`An@JJFFZ~@Hd@DTLb@Vr@FNLL\\dARn@Nh@Tp@HLHJHDNBr@Fv@@N@H?bAAz@I~@MLA`@C^?^AR?FA\\A^?P?h@Cp@EZCNAj@E|@KjAQL@IJo@HYDQBu@HI\\CTARDVRp@CJGRM`@k@n@SVAFKb@G`@ITc@fAc@n@R`AH^RhATp@NVHNRp@Rt@Rv@Rn@Pn@Rj@JXBHBNFh@?\\?RAl@F|B@LBNPfD?HBj@@f@@V@xABvABzA@xAD`B?n@F`BBbCB~ABrAD`CB|ADvB@ZBvBBlAFrC?DDhBBjAEf@@|@@r@DzB@x@hAUlBa@~EeAhAS|Bg@~@OzA]TQP[TiC\\wBd@uAL]PYXg@^o@N?DBBB@Li@z@e@|@g@vAGTKj@Ix@WtCA`@_@pGI|@C\\ALe@dHMhBCTAPUtCAHSlCa@fFAd@?^Bz@PzAn@xCb@~Ap@rBRh@j@xABFfApCn@`Bf@lAb@lALn@F\\T|A^nDDPh@dC\\bBBf@@b@?~@AxD?nAAjD?tFGpEBlI?ZHnF@`A@z@A\\?\\OvHGtBAd@@x@AlE@~@Df@F`@Jn@Lz@BLFZDZN~@PxAvA[`AUt@ONCVE',
    },
  },
  { staffId: 'stf-05', point: { lat: 17.4163, lng: 78.4255 }, seenAt: '14:10' },
  { staffId: 'stf-06', point: { lat: 17.5418, lng: 78.4795 }, seenAt: '14:10' },
  { staffId: 'stf-07', point: { lat: 17.4252, lng: 78.4462 }, seenAt: '14:10' },
  { staffId: 'stf-08', point: { lat: 17.4029, lng: 78.4561 }, seenAt: '14:10' },
  { staffId: 'stf-09', point: { lat: 17.3768, lng: 78.4392 }, seenAt: '14:10' },
  { staffId: 'stf-10', point: { lat: 17.3646, lng: 78.4207 }, seenAt: '14:10' },
  { staffId: 'stf-11', point: { lat: 17.5537, lng: 78.4921 }, seenAt: '13:42' },
  { staffId: 'stf-12', point: { lat: 17.5024, lng: 78.3872 }, seenAt: '14:10' },
  { staffId: 'stf-14', point: { lat: 17.4474, lng: 78.3762 }, seenAt: '14:10', placeId: 'hitec' },
  { staffId: 'stf-16', point: { lat: 17.4708, lng: 78.447 }, seenAt: '14:10', placeId: 'main' },
  {
    staffId: 'stf-17',
    point: null,
    seenAt: '14:10',
    placeId: 'store-02',
    trip: {
      minutes: 15,
      done: 0.3,
      route:
        '_y_iBkeu}Mo@@m@@_AUkAG{A?oDAu@@gBDcABS@i@AwDAI?Y?aBAO?sACG?]?i@?k@A_E@sCC_@?[?{CAaAEaBEqDA[?_D?_@?kGGg@AyB@qA@gDEgAAoAIYEOCOEs@OuA[iCk@}Du@KCe@IOE{Cm@wAYA?KC{@K}@I{@E}@Co@AsB?eA?e@@m@?Q?Q@M?QAYCYE_@ISMWSW[k@eABwANy@Na@N[t@{AHa@DYBa@@g@F{A?EFaCR_FJwB@WLaENuFC}AIi@Mi@a@qAsBkGa@aAa@o@WUa@[g@USGICUEQE}Cq@i@Wo@c@QQUa@Qc@Kg@Ee@CYG{@IkA?OAw@As@A_@AG?IC]M_AK[SiAIWG[CSEY?c@D{@BYDg@Du@P}ABs@LkB?k@COCKGMUSs@_@]Mc@E_FgC{CuA_@QMIeCmAkAm@a@YY[e@OUCWBWLYVy@|@}@bAKFKDKF]LQ@S@o@?_ABm@BM?k@BoEh@u@Pi@Lu@Pi@N?~@AnCDbCApBC`AGpABb@@VBb@BV@nBBzAFlAJd@N`@^`AH`@Ll@@b@@PAb@GdAAVKrAGj@Cf@?^?LCp@?HCp@?VCdACbABn@@JBJ@DDPFZBBZx@\\`AJX@R@HAFCFCHKR_@j@e@l@_@^]X_@ZGDcAn@q@`@ULi@\\g@XQJGF[dEYjDY`C{@Q',
    },
  },
  {
    staffId: 'stf-18',
    point: null,
    seenAt: '14:10',
    trip: {
      minutes: 28,
      done: 0.35,
      route:
        'kgsiBmtx}MlFx@jFv@TDl@HVFd@FfALVDTDB?LD@G~@yBRe@Tm@N_@Xu@\\gAt@b@y@zBM^ABO`@KZg@pAc@fAKTYr@q@lBQf@[|@a@hASp@GVITABEPMf@a@pASl@IXM^YVCLGNe@rBQr@IXU`AOn@IXk@dCa@bBMf@GTUx@CHADc@bBWlAMl@EPCLOl@s@bDc@fBETMd@[rA_@bBg@`CMl@Mh@w@tD]fBADWlAId@e@~Bc@xAi@rBYhAI\\Kd@Kb@UdAz@Jx@F`AAfAS`Cs@NCz@WpAzAn@dAx@pAtA{@r@]TMTKjBs@xBy@FAr@Yj@SrAe@p@Yz@[hRyGrV}Ij@Sb@QxAg@HXeCz@HV^xAXbAPl@Rx@?FFHBL\\jATx@^pAf@nAFLN^h@`@BBtApARNbAx@|BnBp@h@TRZVZL\\RPL@DDPEj@YbB?BCL|CB?J?\\?b@?\\?^?\\?Z?b@?ZBZJPHdBVtCPhCDZZbDEl@Bj@?P@n@DtA@L?JBrAC`A@r@?|AAT?j@ALEfAAX?L?RA\\AH?ZGlBUrBANAN?FAHFHFTPTFDNJLHBBHFBDJP?HBDLj@Ff@BFBVDZFXFd@Bl@@T?RAFAl@Ej@Aj@Gh@[|AG\\k@vBMf@Uz@Uz@Mf@y@|C]nAMd@hAXn@V|A`@n@XTTBBNN\\VFJNZd@p@bCfDFH\\l@j@v@NRV^~@jABNpAxA^R?r@AVAb@FVBvA?BEf@MlASrBAHAB?FUrCBP]zG[zGKjBErAUrFIbBATCx@?Fm@bLCf@E~@GrBE`ASfEAPI`CMpCMtCOvDCr@KjBCb@ANEhAIzAKnCYnFKbCG~AIrCCrAfAjA~ArAh@b@PNPRPRc@`@ONeA`A}BpBkAbAIF[V{C~B{@j@gCpBMJA@uBvAgAr@o@d@MRED[d@gA|AMPEFW^g@hAMd@Gj@ApBE|BCr@AVIvBGhAGt@Gd@QlAUfAMj@CJYtAEVe@pGE`@M|AATMtAANCLEl@ExA?h@CTGPa@r@IPMVELADCFADEp@K?AVM|@CfACZSCiACQBA@CDCPI`@G?SAm@t@GZIb@kAdGYXy@YICICC?',
    },
  },
  { staffId: 'stf-19', point: { lat: 17.4012, lng: 78.4869 }, seenAt: '14:10' },
];

/** Where the stores and warehouses stand. The names are in stores.ts and stock.ts. */
export const livePlaces: (Pick<LivePlace, 'id' | 'kind' | 'lat' | 'lng'> & { address?: string })[] =
  [
    { id: 'main', kind: 'warehouse', lat: 17.4708, lng: 78.447, address: 'Balanagar, Hyderabad' },
    {
      id: 'hitec',
      kind: 'warehouse',
      lat: 17.4474,
      lng: 78.3762,
      address: 'Hitec City, Hyderabad',
    },
    { id: 'store-01', kind: 'store', lat: 17.4938, lng: 78.3999 },
    { id: 'store-02', kind: 'store', lat: 17.4101, lng: 78.4356 },
    { id: 'store-03', kind: 'store', lat: 17.3688, lng: 78.5247 },
    { id: 'store-04', kind: 'store', lat: 17.4384, lng: 78.4983 },
  ];
