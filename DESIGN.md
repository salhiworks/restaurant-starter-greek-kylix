# Kylix: design notes

## The idea

A kylix is a drinking cup, and its outside is a picture that goes all the way
round. So the page is the cup: fired clay at full strength, one frieze turning
around it, and the people in the frieze are making tonight's dinner. Each has a
dish. Everyone is working except the goat, and the headline says so.

## Palette

| Name | Value | Use |
|---|---|---|
| Clay | `#D9622B` | The page |
| Slip | `#17110E` | Every word on clay (5.2:1), the figures, the ordering surfaces |
| Chalk | `#F4EBDD` | Words on slip; form fields |
| Limestone | `#E9E4DA` | The table that food is photographed on |
| Oxblood | `#6B1A2A` | Garments and beards in the frieze; an error's edge |

White on clay is 3.7:1, so there are no white words on clay anywhere. The clay has
a fine tile of grain (`public/clay.webp`), so it reads as fired pottery, not as orange.

## Type

GFS Neohellenic for what is cut: the name, headings, prices. It comes from Greek
inscriptional printing types and has true Greek letters, so the English and the Greek
on a menu line are one hand. Alegreya Sans for what is read.

The headline follows the *stoichedon* way of cutting a text: every letter gets a
square of the same size and the columns line up. Words are never split (the ancients
did; a hungry person should not have to). 16 × 3 squares on a wide screen, 8 × 6 on a phone.

## The first screen

```
 wide                                      phone
 EVERYONE HERE IS                          EVERYONE
 MAKING DINNER                             HERE IS
 EXCEPT THE GOAT    MAKING ...
 ───────── the pot, turning ─────────      ── the pot ──
   cook    boy   octopus   fish   goat       cook   boy
 Pork souvlaki   Grilled octopus           Pork souvlaki
 ██ Menu  The pot  Visit      Order ██     ██ Menu | Order ██
```

- The figures are drawn onto a cylinder in WebGL: they narrow and darken toward the
  edges as paint on a pot does. Without WebGL the same pictures stand in a flat row.
- It drifts, follows the page a little, can be dragged, turned with buttons and
  stopped. With reduced motion it stands still, complete, and the buttons still turn it.
- The name under each figure is a button that opens the dish.
- The black line under the pot carries the site's words and becomes the menu's
  index once it reaches the top. There is no bar above the headline.

## After the pot

A full-width noon photograph on limestone, hard shadows. Then the menu, on
alternating clay, limestone and black. Each category has its own arrangement
(large plates, a table seen from above, or words only); there is no grid of cards.

## Ordering

The dish window is the photograph and the choices; a dish without a photograph shows
the figure that makes it. The order and the checkout are written on a black tablet.
Tracking: five figures on one ground line, scribe, boy, cook, parcel or rider, diner.
A step that has not happened is only scratched in the clay; when the engine says it
happened, the figure is painted. Nothing moves on a timer.

## How the frieze was painted

Six sections at 4k on flat terracotta, black-figure: black silhouettes, lines incised
down to the clay, cream for women's skin, purple-red for garments and beards, faces in
profile, one ground line. The first accepted section was the reference for all others.
The clay was then removed by colour, not by outline, so the incised lines are holes that
show whatever clay the page has. Because the sections became thirteen separate figures on
one ground line, there is no join to hide. On black the same drawings are turned round:
clay figures, black lines.

## What it avoids

Key patterns, columns, olive branches, blue and white, English spelled in Greek
letters, jokes about gods, and any promise of a dish on fire.

## Review rounds

The first round was made with stand-ins, so it judges layout, type and behaviour only.
The other two were made with the finished figures and photographs.

### Round 1 (stand-ins)

1. The first screen broke below 1100 px: at 1024 × 768 the black line of words was cut
   by the window's edge, and at 820 the pot left a gap under it. The pot now takes
   exactly the height the window has left.
2. On a phone the turn buttons lay under the list of names and could not be pressed,
   and a figure's name could take keyboard focus out of sight. Both fixed; found by the suite.
3. The ground line under the tracking figures was cut between one figure and the next on
   a phone. It is one line now, from edge to edge.

In the menu, the square with the plus pushed the Greek name away from the dish it names, and
"from" ran into the price: both fixed.

Also changed: words published in the editor no longer move the page (the inscription keeps
its room), "Open now" became "Taking orders" (the demo takes them around the clock, and the
hours beside it said otherwise), and the wide word spaces of the display face were drawn in.

### Round 2 (the real pictures)

1. On a phone a long heading pushed its figure onto a line of its own and left a hole
   beside it. The figure now stands on the ground line under the heading, next to the words.
2. Two dishes side by side had their prices and plus buttons at different heights. They
   share one line now.
3. The noon caption ran the Greek name into the English sentence, and a third of the phone's
   noon picture was bare stone. The name has its own line and the picture is cut to the food.

The words were also corrected to match the pictures: the octopus lies on fava, the dakos has
capers and an olive (so it lists sulphites), the swordfish has green pepper, the sardines are whole.

### Round 3 (the built site)

1. In the built site the pot sometimes flew round and stood empty. A frame's time can be
   earlier than the clock on a busy page, and the easing ran backwards. Time can no longer
   be negative, and a test holds the first dish in front on such a page.
2. On a tablet the text beside a wide photograph was squeezed into a column of one or two
   words, and the figures floated above their line. The text is under the photograph now and
   the figures stand on the line.
3. The parking note on the visit page had lost the spaces between its words, and the notice
   on a phone left one word alone on its second line.
