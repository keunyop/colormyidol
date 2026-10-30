/** Original, fictional vector illustrations authored for the ColorMyIdol development catalog.
 * No reference photos, external illustrations, artist identities, or logos are used.
 * This source and its clean outputs must remain outside the public directory.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const directory = path.dirname(fileURLToPath(import.meta.url));
const p = (d, extra = '') => `<path d="${d}" ${extra}/>`;
const circle = (x, y, r, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" ${extra}/>`;
const ellipse = (x, y, rx, ry, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" ${extra}/>`;
const rect = (x, y, w, h, r = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ${extra}/>`;
const group = (transform, drawing) => `<g transform="${transform}">${drawing}</g>`;
const fine = 'stroke-width="2.6" fill="none"';
const none = 'fill="none"';

function star(x, y, r = 18, rotation = 0) {
  const coords = Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI * (i / 5 - .5) + rotation;
    const radius = i % 2 ? r * .45 : r;
    return `${x + Math.cos(a) * radius},${y + Math.sin(a) * radius}`;
  }).join(' ');
  return `<polygon points="${coords}" stroke-width="3"/>`;
}
function sparkle(x, y, s = 18) {
  return p(`M ${x} ${y-s} Q ${x+3} ${y-3} ${x+s} ${y} Q ${x+3} ${y+3} ${x} ${y+s} Q ${x-3} ${y+3} ${x-s} ${y} Q ${x-3} ${y-3} ${x} ${y-s} Z`, 'stroke-width="3"');
}
function note(x, y, s = 1, paired = false) {
  return group(`translate(${x} ${y}) scale(${s})`, `${ellipse(0, 30, 12, 8)}${p('M 10 28 V -20 L 43 -28 V 18', none)}${paired ? ellipse(33, 20, 12, 8) : p('M 12 -20 Q 47 -8 29 7', none)}`);
}
function flower(x, y, s = 1) {
  return group(`translate(${x} ${y}) scale(${s})`, `${Array.from({length:6},(_,i)=>group(`rotate(${i*60})`,ellipse(0,-18,10,15))).join('')}${circle(0,0,9)}`);
}
function mic(x, y, s = 1, angle = 0) {
  return group(`translate(${x} ${y}) rotate(${angle}) scale(${s})`, `${rect(-12, 0, 24, 110, 10)}${ellipse(0,-10,27,37)}${p('M -23 -18 H 23 M -25 -5 H 25 M -20 9 H 20 M -11 -44 V 23 M 3 -47 V 26 M 16 -39 V 20', 'stroke-width="2" fill="none"')}${rect(-10,62,20,12,3)}`);
}
function face(type = 'long', expression = 'smile', detailed = false) {
  let back = '', fringe = '';
  if (type === 'long') {
    back = p('M -95 8 C -130 -140 10 -172 86 -99 C 116 -58 106 56 124 170 C 83 194 45 171 0 181 C -50 185 -100 190 -126 166 C -97 103 -120 45 -95 8 Z');
    fringe = p('M -89 -30 C -93 -96 -55 -131 2 -121 C 61 -133 101 -89 91 -25 C 61 -40 21 -59 2 -93 C -20 -56 -56 -39 -89 -30 Z');
    back += p('M -89 53 Q -105 114 -100 153 M 89 54 Q 83 118 104 161 M -74 105 L -76 166 M 72 113 L 83 171',fine);
  } else if (type === 'short') {
    back = p('M -90 2 L -109 -24 L -97 -64 L -117 -67 L -83 -95 L -85 -116 L -48 -116 L -23 -144 L 3 -125 L 33 -139 L 52 -115 L 80 -116 L 87 -87 L 109 -69 L 98 -17 L 83 10 Z');
    fringe = p('M -89 -24 L -82 -69 L -54 -53 L -36 -85 L -8 -58 L 16 -91 L 41 -61 L 62 -77 L 87 -29 L 91 -64 L 70 -102 Q 15 -136 -46 -103 L -91 -74 Z');
  } else if (type === 'curly') {
    back = p('M -95 21 C -135 14 -135 -21 -118 -40 C -145 -65 -117 -99 -96 -98 C -98 -129 -62 -148 -39 -130 C -24 -159 13 -157 29 -134 C 61 -151 89 -128 89 -105 C 125 -106 143 -79 124 -53 C 151 -34 141 -3 120 3 C 143 34 117 61 95 60 C 116 81 93 112 72 99 Q 35 114 0 109 Q -36 115 -71 99 C -99 113 -125 82 -101 59 Z');
    fringe = p('M -91 -26 C -106 -61 -78 -91 -57 -79 C -52 -109 -15 -123 4 -97 C 22 -119 60 -108 66 -80 C 92 -87 109 -58 90 -29 C 73 -46 44 -39 33 -63 C 10 -43 -13 -51 -24 -68 C -44 -42 -72 -49 -91 -26 Z');
  } else if (type === 'wavy') {
    back = p('M -93 21 C -130 -16 -112 -61 -100 -65 C -131 -100 -69 -117 -56 -115 C -56 -151 -8 -151 10 -128 C 41 -153 81 -123 82 -102 C 122 -108 138 -62 113 -44 C 132 -5 103 18 90 31 Z');
    fringe = p('M -94 -20 C -102 -66 -76 -85 -38 -83 C -20 -117 39 -121 65 -93 C 91 -84 105 -51 90 -23 C 57 -33 29 -44 18 -74 C -13 -41 -48 -30 -94 -20 Z');
  } else if (type === 'braids') {
    back = `${p('M -93 15 C -144 -90 -55 -155 6 -135 C 87 -145 128 -85 95 20 Z')}${p('M -90 37 C -125 41 -131 69 -112 84 C -139 96 -132 124 -113 131 C -143 150 -125 182 -99 180 C -83 150 -89 127 -99 115 C -71 92 -84 69 -90 37 Z')}${p('M 90 37 C 125 41 131 69 112 84 C 139 96 132 124 113 131 C 143 150 125 182 99 180 C 83 150 89 127 99 115 C 71 92 84 69 90 37 Z')}${p('M -114 178 L -130 203 L -99 194 L -82 211 L -86 179 Z')}${p('M 114 178 L 130 203 L 99 194 L 82 211 L 86 179 Z')}`;
    fringe = p('M -94 -24 C -113 -101 -40 -139 0 -114 C 59 -143 112 -84 94 -22 C 49 -37 17 -67 0 -92 C -13 -60 -54 -36 -94 -24 Z');
  }
  const eyes = expression === 'happy'
    ? p('M -62 8 Q -42 -12 -23 8 M 23 8 Q 42 -12 62 8',none)
    : `${p('M -65 -3 Q -44 -17 -24 -3 M 24 -3 Q 44 -17 65 -3',none)}${ellipse(-43,9,7,12)}${ellipse(43,9,7,12)}${circle(-42,7,2,'fill="#222" stroke="none"')}${circle(44,7,2,'fill="#222" stroke="none"')}`;
  return `${back}${p('M -86 -42 C -94 -4 -82 63 -43 94 Q 0 130 43 94 C 82 63 94 -4 86 -42 Q 12 -109 -86 -42 Z')}${ellipse(-88,27,10,20)}${ellipse(88,27,10,20)}${fringe}${eyes}${p('M -57 -24 Q -43 -32 -27 -27 M 27 -27 Q 43 -32 57 -24',fine)}${p('M -1 20 L -6 36 L 4 37',fine)}${expression === 'happy' ? p('M -22 55 Q 0 91 22 55 Z') : p('M -22 58 Q 0 76 22 58',none)}${p('M -67 38 L -56 41 M 56 41 L 67 38',fine)}${detailed ? `${circle(-88,62,9)}${circle(88,62,9)}` : ''}`;
}
function chibiFace(type = 'short', happy = false) {
  return group('scale(1.23 1.08)',face(type, happy ? 'happy' : 'smile'));
}
function hands(x,y,s=1,angle=0) {
  return group(`translate(${x} ${y}) rotate(${angle}) scale(${s})`,p('M -18 24 L -24 -3 Q -27 -18 -19 -20 Q -12 -22 -9 -4 L -8 -28 Q -7 -40 0 -39 Q 8 -39 8 -25 L 10 -5 L 15 -29 Q 20 -39 26 -33 Q 30 -29 26 -15 L 23 2 Q 38 -17 43 -7 Q 47 -2 37 10 L 22 35 Q -2 56 -18 24 Z'));
}
function guitar(x,y,s=1,angle=0,detailed=false) {
  return group(`translate(${x} ${y}) rotate(${angle}) scale(${s})`,`${p('M -39 10 C -92 12 -109 64 -78 98 C -129 150 -113 230 -50 244 C 12 270 96 237 103 177 C 110 135 74 102 63 89 C 90 47 62 9 32 10 L 32 -190 L -33 -190 Z')}${rect(-34,-247,67,68,15)}${rect(-17,-190,33,300,3)}${ellipse(0,135,38,39)}${ellipse(0,135,27,28)}${rect(-39,195,77,13,3)}${p('M -10 -230 V 204 M 0 -230 V 204 M 10 -230 V 204', 'stroke-width="1.7" fill="none"')}${p('M -32 -228 H -48 M -32 -207 H -48 M 32 -228 H 48 M 32 -207 H 48', none)}${[40,75,110,145,180].map(v=>p(`M -16 ${-v} H 16`,'stroke-width="2"')).join('')}${detailed ? `${p('M -68 127 C -93 147 -90 192 -56 215 M 70 128 Q 91 157 80 185',fine)}${flower(-55,171,.6)}` : ''}`);
}
function keyboard(x,y,s=1) {
  const keys = Array.from({length:15},(_,i)=>rect(i*22,0,22,83,0,'stroke-width="2.5"')).join('');
  const sharps = [0,1,3,4,5,7,8,10,11,12].map(i=>rect(15+i*22,0,13,49,0,'fill="white" stroke-width="2"')).join('');
  return group(`translate(${x} ${y}) scale(${s})`,`${rect(-20,-43,370,143,13)}${keys}${sharps}${circle(9,-21,7)}${circle(39,-21,7)}${rect(244,-31,80,20,5)}${p('M 60 100 L 270 210 M 265 100 L 60 210 M 40 212 H 86 M 244 212 H 291',none)}`);
}
function plant(x,y,s=1) {
  return group(`translate(${x} ${y}) scale(${s})`,`${p('M -37 0 L -27 89 H 27 L 37 0 Z')}${rect(-43,-10,86,19,5)}${p('M 0 -11 V -118 M 0 -61 L -45 -97 M 0 -37 L 43 -78',none)}${p('M 0 -90 C -42 -137 -4 -171 0 -171 C 43 -135 24 -113 0 -90 Z')}${p('M -8 -64 C -59 -53 -80 -84 -75 -111 C -39 -116 -10 -101 -8 -64 Z')}${p('M 8 -37 C 58 -24 87 -57 75 -88 C 43 -87 16 -68 8 -37 Z')}`);
}
function stage(x=105,y=140,w=590,h=665) {
  return `${p(`M ${x} ${y+h} V ${y+180} Q ${x} ${y} ${x+w/2} ${y} Q ${x+w} ${y} ${x+w} ${y+180} V ${y+h}`,none)}${p(`M ${x+25} ${y+h} V ${y+190} Q ${x+25} ${y+30} ${x+w/2} ${y+30} Q ${x+w-25} ${y+30} ${x+w-25} ${y+190} V ${y+h}`,fine)}${rect(x-25,y+h,w+50,36,12)}${rect(x-40,y+h+36,w+80,25,8)}`;
}
function littleSinger(x,y,s=1,type='short',arm='wave') {
  let arms = arm === 'wave'
    ? `${p('M -74 165 L -133 125 L -111 90 L -36 128 Z')}${hands(-129,89,.65,-30)}${p('M 72 158 L 127 104 L 145 127 L 97 204 Z')}${hands(148,97,.65,30)}`
    : `${p('M -74 160 L -121 221 L -91 241 L -40 196 Z')}${ellipse(-103,239,17,22)}${p('M 68 167 L 104 203 L 134 162 L 155 183 L 116 248 L 43 210 Z')}${ellipse(143,168,18,23)}`;
  return group(`translate(${x} ${y}) scale(${s})`,`${p('M -44 306 L -49 421 L -12 421 L 4 318 L 27 421 L 67 421 L 57 302 Z')}${p('M -49 408 L -15 408 L -7 444 L -72 444 Q -76 421 -49 408 Z')}${p('M 27 408 L 64 408 Q 91 421 84 444 H 26 Z')}${arms}${p('M -36 105 L -67 126 L -83 189 L -66 207 L -73 313 Q 5 342 77 313 L 64 207 L 88 186 L 64 126 L 32 105 Z')}${p('M -25 98 L -25 122 Q 0 144 26 122 L 26 98 Z')}${p('M -34 120 L -17 167 L 0 144 L 18 167 L 35 119 M 0 145 V 319 M -55 230 H -20 V 264 H -55 M 21 230 H 57 V 264 H 21',fine)}${group('translate(0 0)',face(type,'smile'))}`);
}

const drawings = {
  'nova-moon-microphone': `${p('M 178 179 C 88 270 117 383 221 401 C 142 325 163 238 212 208 Z')}${star(636,235,27)}${sparkle(160,481)}${star(610,460,17)}${note(623,608,.8)}${p('M 291 466 Q 224 476 200 537 L 179 815 Q 400 893 610 815 L 585 539 Q 563 478 504 466 L 451 448 H 345 Z')}${p('M 327 430 L 326 482 Q 396 537 466 481 L 465 429 Z')}${p('M 326 470 L 273 489 L 327 579 L 400 520 L 469 580 L 521 490 L 467 470 M 400 522 V 834',none)}${p('M 245 561 L 256 711 L 318 653 L 350 681 L 273 799 Q 243 826 211 785 L 201 738 M 554 558 L 528 713 L 466 650 L 434 683 L 502 795 Q 535 822 568 779 L 585 737',none)}${group('translate(400 321)',face('long','smile'))}${mic(327,583,.8,-16)}${p('M 309 651 Q 295 634 306 623 L 336 613 Q 352 615 350 628 L 330 637 Q 356 634 357 647 Q 358 660 338 664 L 325 687 Z')}${hands(454,653,.75,-35)}${star(397,641,25)}${p('M 279 809 Q 400 855 521 809',fine)}${sparkle(607,366,14)}`,
  'lio-cloud-headphones': `${p('M 173 230 C 135 235 124 203 145 183 C 128 148 176 128 193 153 C 215 120 254 151 242 175 C 281 171 289 228 257 230 Z')}${star(626,200,25)}${note(155,440,.85)}${p('M 283 470 Q 218 479 190 558 L 165 833 Q 400 877 635 833 L 610 558 Q 581 479 517 470 L 459 455 H 341 Z')}${p('M 341 391 L 341 486 Q 400 523 459 486 L 459 391 Z')}${p('M 306 470 C 273 526 313 572 400 592 C 487 572 527 526 494 470 M 314 513 Q 400 558 486 513',none)}${p('M 278 558 L 270 810 M 522 558 L 530 810 M 309 716 Q 400 681 491 716 L 468 795 H 332 Z M 352 580 V 657 M 449 580 V 657',none)}${rect(345,643,14,30,6)}${rect(442,643,14,30,6)}${group('translate(400 314)',face('short','happy'))}${p('M 285 316 C 266 148 534 148 515 316', 'fill="none" stroke-width="16"')}${rect(275,291,31,83,14)}${rect(494,291,31,83,14)}${p('M 301 363 Q 289 434 332 469',none)}${star(400,653,28)}${sparkle(642,452,21)}`,
  'moonlight-duet': `${stage()}${Array.from({length:7},(_,i)=>circle(167+i*78,232+Math.abs(3-i)*13,8)).join('')}${p('M 158 204 Q 400 311 643 204',fine)}${star(400,316,29)}${littleSinger(275,429,.64,'long','wave')}${littleSinger(516,426,.66,'wavy','sing')}${mic(601,557,.42,-16)}${p('M 400 496 V 801 M 368 801 H 432',none)}${mic(400,470,.55,-10)}${note(176,399,.55,true)}${note(619,404,.6,true)}${p('M 164 742 H 249 L 267 803 H 143 Z M 555 742 H 640 L 661 803 H 537 Z')}${p('M 167 760 H 244 M 171 775 H 248 M 559 761 H 638 M 555 778 H 642',fine)}${sparkle(399,644,19)}${p('M 169 893 Q 193 865 215 893 M 247 902 Q 272 867 297 902 M 339 899 Q 364 859 389 899 M 432 901 Q 457 869 482 901 M 523 899 Q 547 866 573 899 M 608 895 Q 631 864 651 895',none)}`,
  'aria-daisy-portrait': `${flower(159,207,1.3)}${flower(620,240,.9)}${sparkle(626,411,20)}${p('M 290 479 Q 215 489 186 568 L 163 850 H 636 L 613 568 Q 584 489 510 479 L 466 457 H 335 Z')}${p('M 342 388 L 341 485 Q 400 522 459 485 L 458 388 Z')}${p('M 331 472 L 283 490 L 323 589 L 398 529 L 474 589 L 517 490 L 469 473 M 398 530 V 848',none)}${p('M 241 571 L 267 737 L 226 796 L 187 772 M 558 574 L 532 677 L 499 566 L 466 579 L 485 756 Q 511 801 546 760 L 610 607',none)}${p('M 468 585 L 460 561 Q 449 542 463 533 Q 480 534 481 548 Q 470 503 486 502 Q 500 504 500 552 Q 506 520 518 527 Q 529 537 517 568 L 499 590 Z')}${group('translate(400 311)',face('curly','smile',true))}${p('M 292 319 Q 269 143 507 192 Q 533 237 515 320','fill="none" stroke-width="13"')}${rect(285,292,23,68,10)}${rect(493,292,23,68,10)}${flower(308,650,.75)}${flower(477,647,.55)}${flower(345,758,.62)}${flower(451,795,.58)}${p('M 292 680 L 310 701 L 330 681 M 451 694 L 472 715 L 493 694 M 316 813 L 331 831 L 349 813',fine)}${circle(410,609,5)}${circle(410,693,5)}${circle(410,777,5)}${note(155,448,.7,true)}`,
  'juno-acoustic-afternoon': `${star(157,208,25)}${note(626,230,.8,true)}${p('M 286 473 Q 212 495 184 569 L 169 837 H 633 L 613 569 Q 585 495 515 473 L 461 448 H 343 Z')}${p('M 339 390 V 489 Q 400 534 461 489 V 390 Z')}${p('M 316 473 L 290 521 L 342 565 L 400 526 L 461 565 L 516 521 L 486 472 M 400 530 V 833',none)}${group('translate(400 314)',face('wavy','smile'))}${p('M 248 560 L 266 700 L 388 737 L 381 773 L 234 750 Q 202 739 197 691 M 552 558 L 549 655 L 616 573 L 642 599 L 575 714 Q 542 750 513 718',none)}${guitar(430,627,.79,38)}${p('M 374 717 Q 399 699 421 720 L 445 739 Q 452 750 440 755 L 416 744 Q 440 765 426 772 L 399 752 Q 416 774 403 779 L 378 759 L 367 738 Z')}${p('M 588 589 Q 592 560 606 551 Q 618 547 620 560 L 611 576 Q 637 554 644 565 Q 650 577 627 594 L 614 613 Z')}${sparkle(164,510,21)}${p('M 251 821 H 302 M 560 814 H 597',fine)}`,
  'aria-keyboard-session': `${rect(119,134,562,689,110)}${p('M 129 300 H 670 M 267 145 V 298 M 529 144 V 298',fine)}${p('M 141 254 L 177 229 L 209 255 L 244 208 L 285 255 L 326 231 L 367 254 L 397 216 L 432 255 L 472 234 L 513 255 L 555 208 L 594 255 L 630 233 L 664 251',fine)}${p('M 299 485 Q 253 488 237 556 L 233 652 H 547 L 555 550 Q 543 497 489 484 L 451 461 H 341 Z')}${p('M 350 414 V 478 Q 395 514 443 478 V 414 Z')}${p('M 291 532 L 301 613 L 368 627 L 362 655 L 268 638 Q 246 626 244 595 M 503 532 L 493 607 L 433 627 L 440 657 L 527 637 Q 551 627 550 598',none)}${group('translate(398 363) scale(.72)',face('curly','happy',true))}${p('M 296 729 L 276 859 H 315 L 354 732 M 440 738 L 481 856 H 521 L 505 726',none)}${p('M 274 852 L 315 852 L 330 881 H 255 Z M 478 849 L 517 849 L 545 879 H 475 Z')}${keyboard(217,646,1.1)}${p('M 351 627 Q 374 615 388 629 L 393 652 H 348 Z M 424 627 Q 442 615 455 629 L 460 652 H 418 Z')}${plant(141,748,.62)}${note(615,425,.7,true)}${flower(622,575,.75)}${p('M 363 183 Q 396 150 430 183 L 430 216 H 363 Z')}${circle(396,192,7)}`,
  'tiny-beat-singer': `${star(166,257,35)}${star(628,215,23)}${note(625,474,.85)}${sparkle(156,614,22)}${p('M 340 686 L 337 802 L 378 802 L 401 709 L 423 802 L 465 802 L 462 686 Z')}${p('M 337 791 H 379 L 386 845 H 309 Q 301 815 337 791 Z')}${p('M 423 791 H 465 Q 499 815 491 845 H 415 Z')}${p('M 321 493 L 251 563 L 282 595 L 345 556 Z')}${hands(252,567,.7,-66)}${p('M 478 502 L 530 566 L 563 511 L 589 531 L 552 620 Q 532 641 511 621 L 452 570 Z')}${p('M 354 469 L 319 490 L 304 581 L 326 589 L 315 702 Q 400 738 483 702 L 471 589 L 493 580 L 477 491 L 447 469 Z')}${p('M 376 445 V 480 Q 400 500 424 480 V 445 Z')}${p('M 349 485 L 374 533 L 400 508 L 427 533 L 453 485 M 400 510 V 714 M 344 615 H 375 V 647 H 344 M 424 615 H 457 V 647 H 424',fine)}${group('translate(400 336)',chibiFace('short'))}${p('M 264 334 Q 251 147 538 234 Q 552 275 537 334','fill="none" stroke-width="15"')}${rect(258,311,30,74,12)}${rect(513,311,30,74,12)}${mic(568,496,.6,15)}${ellipse(572,536,19,24)}${p('M 316 829 H 379 M 421 829 H 485',fine)}`,
  'tiny-twirl-dancer': `${flower(157,246,1)}${star(650,380,28)}${note(177,584,.7,true)}${p('M 350 678 L 332 793 L 370 804 L 406 699 Z')}${p('M 427 689 L 499 743 L 547 701 L 566 728 L 507 789 Q 493 799 478 786 L 403 744 Z')}${p('M 329 783 L 368 795 L 378 840 L 302 823 Q 294 801 329 783 Z')}${p('M 544 696 L 563 719 L 594 712 Q 612 698 601 681 L 574 672 Z')}${p('M 331 494 L 261 468 L 229 414 L 205 430 L 236 505 L 315 553 Z')}${hands(210,410,.65,-37)}${p('M 466 492 L 540 467 L 567 411 L 590 425 L 562 504 L 484 553 Z')}${hands(584,406,.65,32)}${p('M 361 464 L 329 488 L 337 561 L 316 598 L 282 692 Q 393 740 513 681 L 464 592 L 461 560 L 474 488 L 438 465 Z')}${p('M 379 441 V 474 Q 400 496 422 474 V 440 Z')}${p('M 343 552 Q 400 579 458 551 L 464 582 Q 400 606 333 581 Z')}${p('M 346 610 L 329 688 M 385 617 L 382 706 M 422 615 L 438 700 M 459 608 L 481 686',fine)}${star(399,534,21)}${group('translate(398 326) rotate(-7)',chibiFace('braids',true))}${p('M 172 717 Q 198 743 235 742 M 574 571 Q 613 556 629 517 M 197 753 Q 218 765 249 761',none)}${sparkle(623,223,20)}`,
  'tiny-synth-explorer': `${rect(128,129,545,696,95)}${star(198,208,25)}${star(583,226,18)}${p('M 175 284 Q 398 187 625 284',fine)}${p('M 331 498 Q 284 510 268 555 L 259 641 H 535 L 529 550 Q 517 508 467 498 L 432 478 H 369 Z')}${p('M 377 461 V 497 Q 402 521 427 497 V 461 Z')}${p('M 301 555 L 314 613 L 364 635 L 352 662 L 283 645 Q 263 636 263 613 M 497 554 L 482 612 L 436 634 L 446 662 L 514 644 Q 537 634 536 612',none)}${flower(345,554,.48)}${flower(457,565,.45)}${star(400,586,16)}${group('translate(400 349) scale(.91)',chibiFace('curly'))}${keyboard(194,651,1.12)}${p('M 351 630 Q 369 617 386 634 L 391 653 H 346 Z M 423 630 Q 442 617 457 634 L 463 653 H 419 Z')}${p('M 305 772 V 851 H 345 L 358 774 M 435 775 L 454 849 H 494 L 484 774',none)}${p('M 306 842 H 346 L 355 878 H 279 Q 275 853 306 842 Z M 453 840 H 493 Q 522 855 518 879 H 446 Z')}${note(167,427,.6,true)}${note(591,427,.6)}${flower(168,572,.63)}${flower(631,577,.63)}`,
  'weekend-drumbeat': `${stage(108,148,584,667)}${star(400,228,27)}${p('M 298 466 Q 251 481 231 539 L 223 674 H 578 L 570 539 Q 550 482 504 466 L 449 451 H 351 Z')}${p('M 356 407 V 477 Q 399 511 447 477 V 407 Z')}${p('M 339 471 L 400 535 L 466 471 M 400 536 V 650',none)}${group('translate(400 346) scale(.78)',face('short','happy'))}${p('M 258 521 L 209 478 L 250 413 L 275 430 L 249 474 L 304 498 M 542 522 L 589 478 L 550 412 L 524 429 L 551 475 L 498 497',none)}${ellipse(265,416,16,23)}${ellipse(536,416,16,23)}${p('M 257 402 L 216 332 M 542 402 L 589 334','fill="none" stroke-width="8"')}${p('M 162 579 V 805 M 135 805 H 190 M 637 579 V 805 M 607 805 H 665',none)}${ellipse(163,573,75,13)}${ellipse(638,573,75,13)}${circle(400,734,113)}${circle(400,734,96)}${star(400,734,40)}${rect(233,615,101,76,13)}${ellipse(284,615,51,13)}${rect(467,615,101,76,13)}${ellipse(518,615,51,13)}${p('M 286 690 L 260 807 M 517 690 L 543 807 M 318 818 L 297 852 M 482 818 L 503 852',none)}${p('M 273 633 V 673 M 303 633 V 673 M 503 633 V 673 M 533 633 V 673',fine)}${note(183,363,.6,true)}${note(608,365,.6,true)}`,
  'rooftop-rehearsal': `${rect(105,128,590,708,75)}${p('M 117 384 H 162 V 308 H 211 V 335 H 250 V 256 H 300 V 365 H 338 V 318 H 380 V 384 M 452 384 H 488 V 281 H 535 V 342 H 579 V 307 H 631 V 366 H 683',fine)}${p('M 118 211 Q 400 333 682 211',none)}${Array.from({length:8},(_,i)=>`${p(`M ${157+i*69} ${228+Math.sin(i/7*Math.PI)*40} V ${248+Math.sin(i/7*Math.PI)*40}`,fine)}${circle(157+i*69,255+Math.sin(i/7*Math.PI)*40,9)}`).join('')}${p('M 118 752 H 685 M 118 786 H 685 M 204 752 L 191 831 M 359 752 L 352 831 M 515 752 L 524 831 M 643 752 L 665 831',fine)}${littleSinger(296,450,.62,'wavy','sing')}${guitar(329,598,.46,34,true)}${littleSinger(510,446,.61,'braids','sing')}${mic(593,547,.36,-20)}${plant(166,677,.66)}${plant(637,685,.65)}${rect(366,713,83,95,7)}${circle(408,746,19)}${circle(408,786,12)}${p('M 379 726 H 389 M 428 726 H 438',fine)}${note(407,422,.55,true)}${star(409,182,22)}${p('M 244 857 Q 398 893 564 857',fine)}`,
  'quiet-guitar-corner': `${guitar(400,523,1.04,0)}${star(173,270,34)}${star(618,315,27)}${note(173,510,1,true)}${note(595,592,.9)}${sparkle(232,707,24)}${flower(620,790,1.2)}${p('M 620 821 L 620 866 M 620 844 Q 584 820 580 840 Q 590 864 620 858',none)}${rect(143,839,292,25,5)}${rect(161,814,284,25,5)}${p('M 188 814 V 839 M 205 839 V 864 M 414 817 V 837',fine)}${p('M 491 857 H 564',none)}${star(561,192,17)}${sparkle(255,177,17)}`,
};

await mkdir(directory, { recursive: true });
for (const [slug, drawing] of Object.entries(drawings)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="3000" viewBox="0 0 800 1000" role="img"><title>${slug.replaceAll('-', ' ')} — original fictional demo line art</title><rect width="800" height="1000" fill="white"/><g fill="white" stroke="#222222" stroke-width="4.3" stroke-linecap="round" stroke-linejoin="round">${drawing}</g></svg>\n`;
  await writeFile(path.join(directory, `${slug}.svg`), svg, 'utf8');
}
console.log(`Wrote ${Object.keys(drawings).length} original fictional SVG illustrations.`);
