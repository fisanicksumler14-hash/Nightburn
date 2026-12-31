// NIGHTBURN World Tour. Performance numbers are deliberately balanced arcade stats.
(() => {
  const IT='意大利',DE='德国',FR='法国',UK='英国',US='美国',JP='日本';
  const C='经典跑车',S='超级跑车',H='极限超跑',G='豪华 GT',J='日系跑车',L='豪华轿车';
  const cars=[
    // code, make, model, country, class, unboosted speed, acceleration, grip, synth, factory paint
    ['apex','NIGHTBURN','APEX 01','原创','街头改装',287,1,1,'V8',0xff540c],

    ['f40','Ferrari','F40',IT,C,308,.99,.94,'V8',0xf1100b],
    ['laf','Ferrari','LaFerrari',IT,H,325,1.14,1.07,'V12',0xff210d],
    ['296','Ferrari','296 GTB',IT,S,307,1.12,1.13,'V6',0xffba13],
    ['sp3','Ferrari','Daytona SP3',IT,H,321,1.09,1.10,'V12',0x9f0b18],
    ['miura','Lamborghini','Miura',IT,C,279,.98,1.10,'V12',0xffa115],
    ['count','Lamborghini','Countach',IT,C,296,1.01,.99,'V12',0xfaffff],
    ['aven','Lamborghini','Aventador',IT,S,318,1.09,1.02,'V12',0xff720a],
    ['rev','Lamborghini','Revuelto',IT,H,329,1.15,1.04,'V12',0xc2ff15],
    ['zonda','Pagani','Zonda',IT,H,319,1.06,1.08,'V12',0xc7d0d4],
    ['huayra','Pagani','Huayra',IT,H,331,1.09,1.00,'V12',0x807672],
    ['utopia','Pagani','Utopia',IT,H,320,1.06,1.13,'V12',0xe2d6c2],
    ['mc20','Maserati','MC20',IT,S,312,1.1,1.09,'V6',0xe2faff],
    ['grant','Maserati','GranTurismo',IT,G,296,1.02,1.03,'V6',0x18569a],
    ['vey','Bugatti','Veyron',FR,H,334,1.07,.92,'W16',0x226dfc],
    ['chi','Bugatti','Chiron',FR,H,340,1.13,.9,'W16',0x0049db],

    ['gt3','Porsche','911 GT3 RS',DE,S,303,1.09,1.20,'F6',0xe6eaff],
    ['cgt','Porsche','Carrera GT',DE,S,314,1.08,1.08,'V10',0xcad0cc],
    ['718','Porsche','718',DE,S,288,1.13,1.22,'F6',0x1da689],
    ['one','Mercedes-AMG','AMG ONE',DE,H,329,1.18,1.12,'V6',0xbec7ce],
    ['sls','Mercedes-AMG','SLS AMG',DE,G,308,1.01,.99,'V8',0xe0070f],
    ['r8','Audi','R8',DE,S,307,1.07,1.13,'V10',0x007dcb],

    ['p1','McLaren','P1',UK,H,320,1.14,1.11,'V8',0xff8403],
    ['720','McLaren','720S',UK,S,317,1.11,1.09,'V8',0xf2891a],
    ['750','McLaren','750S',UK,S,320,1.13,1.11,'V8',0x25d0ff],
    ['art','McLaren','Artura',UK,S,307,1.14,1.13,'V6',0xc8fc15],
    ['db5','Aston Martin','DB5',UK,C,258,.94,1.15,'I6',0xd2d3d1],
    ['van','Aston Martin','Vantage',UK,G,309,1.08,1.04,'V8',0x598c38],
    ['val','Aston Martin','Valhalla',UK,H,325,1.16,1.10,'V8',0x087569],
    ['elise','Lotus','Elise',UK,S,268,1.14,1.25,'I4',0xf8cc12],
    ['evija','Lotus','Evija',UK,H,319,1.24,1.05,'EV',0xdadee3],

    ['c8','Chevrolet','Corvette C8 Z06',US,S,308,1.09,1.04,'V8',0xf5d611],
    ['gt40','Ford','GT40',US,C,302,1.02,1.05,'V8',0x77bdde],
    ['fgt','Ford','GT',US,S,321,1.11,1.07,'V6',0x064fca],
    ['viper','Dodge','Viper',US,S,316,1.04,.95,'V10',0xb4101c],
    ['f5','Hennessey','Venom F5',US,H,340,1.16,.91,'V8',0xffdf15],

    ['nsx','Honda','NSX',JP,J,302,1.11,1.14,'V6',0xfa201a],
    ['lfa','Lexus','LFA',JP,J,313,1.05,1.08,'V10',0xf5f6ef],
    ['mx5','Mazda','MX-5 Miata',JP,J,255,1.08,1.25,'I4',0xbb0d21],
    ['rx7','Mazda','RX-7',JP,J,286,1.10,1.17,'ROTARY',0xffda05],
    ['gtr','Nissan','GT-R',JP,J,315,1.15,1.00,'V6',0x3b454e],

    ['cont','Bentley','Continental GT',UK,G,305,1.03,.99,'W12',0x025347],
    ['spectre','Rolls-Royce','Spectre',UK,G,280,1.12,1.00,'EV',0x6c3b83],
    ['sclass','Mercedes-Benz','S-Class',DE,L,278,.99,1.06,'V8',0x272b36]
  ];
  window.fleet=cars.map(([id,make,name,country,family,speed,acc,grip,voice,paint])=>
    ({id,make,name,country,family,speed,acc,grip,voice,paint}));
})();
