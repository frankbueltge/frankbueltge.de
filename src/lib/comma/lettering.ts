// src/lib/comma/lettering.ts — how wide a word is, before a browser has drawn it (2026-12-28). Pure.
//
// The three pictures of Comma set names beside each other: outlets under a staff, countries on a dial, codes on tiles.
// Whether two of them touch has to be known where the picture is laid out, on the server too, and it has to come out the
// same in both places. So the widths of the letters are kept here, in thousandths of the type size, read with fontTools
// from the font files the page ships (@fontsource). A letter with an accent is as wide as the letter without it; the
// small corrections a font makes between two letters are left out, which makes a word here a little wider than drawn.

const ORDER = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~’·…'

export type Face = readonly number[]
const face = (values: string): Face => values.trim().split(/\s+/).map(Number)

/** Literata italic, weight 500, at the size of a lyric: the outlets under the staff */
export const LYRIC = face(`
  190 346 419 683 518 832 753 262 351 351 479 582 340 357 330 452 599 404 531 540 573 537 557 526 547 550 336 346
  582 582 582 522 898 704 634 632 751 604 574 661 773 373 382 710 597 957 754 730 615 719 699 518 639 765 703 1016
  707 682 629 340 430 344 601 503 498 591 585 500 593 492 395 571 602 310 308 561 294 894 610 555 597 562 483 459
  410 606 543 799 545 547 490 379 421 379 593 273 335 976
`)

/** Literata italic, weight 400: the lines beside the title */
export const TITLE = face(`
  190 337 403 679 498 827 730 251 328 329 475 582 331 353 320 443 572 381 516 525 554 522 538 518 533 530 320 336
  582 582 582 511 861 691 616 619 735 593 561 642 760 359 367 688 584 932 746 715 590 703 678 498 621 748 690 1001
  687 670 613 319 412 322 582 498 498 571 566 486 573 477 382 551 587 298 296 548 282 876 596 539 576 541 464 441
  402 593 533 786 531 538 477 363 406 364 583 268 319 958
`)

/** Barlow Condensed, weight 600: the names on the dial */
export const DIAL = face(`
  200 269 306 606 434 772 581 152 279 279 361 439 199 325 211 386 450 274 425 426 459 428 429 392 434 423 252 218
  439 439 439 413 759 456 462 457 472 435 415 462 477 224 443 477 415 538 507 467 457 455 461 434 452 478 471 665
  460 456 406 330 386 330 413 405 206 434 437 422 437 426 291 431 439 215 211 433 199 665 439 432 441 441 313 398
  282 438 415 592 417 403 368 319 171 319 480 165 215 679
`)

/** Space Grotesk, weight 700: codes and outlets on the tiles */
export const SIGN = face(`
  254 298 514 636 606 758 591 294 398 390 540 620 294 432 298 388 648 452 594 608 636 600 618 554 600 618 298 298
  620 620 620 578 1014 634 664 644 666 554 534 662 656 264 610 626 542 882 670 676 604 676 632 606 588 672 618 898
  644 624 576 358 388 358 620 620 296 578 638 586 638 577 436 638 616 266 268 564 266 854 616 612 638 638 396 524
  456 616 548 784 592 616 518 466 258 466 620 294 218 798
`)

/** What a letter counts that no table names. */
const UNKNOWN = 600

const letter = (c: string, of: Face): number => {
  const at = ORDER.indexOf(c)
  if (at >= 0) return of[at] || UNKNOWN
  const plain = ORDER.indexOf(c.normalize('NFD')[0] ?? '')
  return plain >= 0 ? of[plain] || UNKNOWN : UNKNOWN
}

/** How wide `text` stands at `px`. */
export const widthOf = (text: string, px: number, of: Face): number => ([...text].reduce((sum, c) => sum + letter(c, of), 0) * px) / 1000

/** `text`, cut short with an ellipsis if it is wider than `max`; empty if not even a letter fits. */
export function fitTo(text: string, px: number, max: number, of: Face): string {
  if (widthOf(text, px, of) <= max) return text
  const letters = [...text]
  while (letters.length && widthOf(`${letters.join('')}…`, px, of) > max) letters.pop()
  return letters.length ? `${letters.join('').trimEnd()}…` : ''
}
