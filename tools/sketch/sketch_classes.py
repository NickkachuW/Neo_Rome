"""Diagram for zoning item 59: who lives where, on the several-peaks city profile."""
import sys
src = open('/home/claude/plan/sketch_skyline.py').read().split("rect(0, 0, W, HEAD, '#1a1220')")[0]
src = src.replace("H = HEAD + 3 * PH", "H = HEAD + PH + 300")
ns = {}; exec(src, ns)
rect, text, panel, W, HEAD, PH, c, rgb = ns['rect'], ns['text'], ns['panel'], ns['W'], ns['HEAD'], ns['PH'], ns['c'], ns['rgb']
V, S, K, T, MK, WK = ns['villas'], ns['stepped'], ns['stacked'], ns['towers'], ns['market'], ns['works']
rect(0, 0, W, HEAD + PH + 300, '#1a1220')
text(18, 44, 'Item 59: who lives where (the class map on the several-peaks profile)', 30, bold=True, box=False)
text(18, 78, 'The player decides this by painting. Nothing in the game moves people; the shade is the class.', 19, '#d8cdb8', box=False)
panel(0, 'The city in profile', 'Each shade is a kind of place, and so a kind of people.', [
    dict(f=V, x0=70, x1=190, label='villas'), dict(f=S, x0=190, x1=360, a=(18, 50), label='stepped'),
    dict(f=T, x0=360, x1=540, a=(120, 290), k=dict(dens=1.4), label='temple quarter'), dict(f=S, x0=540, x1=640, a=(18, 40), label='stepped'),
    dict(f=MK, x0=640, x1=740, label='market'), dict(f=K, x0=740, x1=830, a=(45, 90), label='stacked'),
    dict(f=T, x0=830, x1=1030, a=(240, 400), k=dict(kind='imperial', dens=1.6), label='imperial skyline'),
    dict(f=K, x0=1030, x1=1170, a=(45, 100), label='stacked'), dict(f=V, x0=1170, x1=1300, label='villas'),
    dict(f=T, x0=1300, x1=1470, a=(120, 210), k=dict(kind='academy', wall=(8, 12), dens=1.2), label='academy plaza'),
    dict(f=S, x0=1470, x1=1600, a=(18, 45), label='stepped'), dict(f=WK, x0=1600, x1=1700, label='works')], 9)
cards = [('#d9b25a', 'Villas', 'Senators in the low band (1 to 2 floors).', 'Knights, rich merchants and officials higher up.'),
         ('#d98f6a', 'Stepped insulae', 'Citizens of middling means:', 'shopkeepers, craftsmen, clerks, veterans.'),
         ('#b8405e', 'Stacked insulae', 'The poor, migrants and labourers.', 'The cheapest rooms are at the top.'),
         ('#3f9a8c', 'Market quarter', 'Traders, living above their shops.', ''),
         ('#8a4fa0', 'Temple quarter', 'Guild masters and bankers,', 'at the top of their own towers.'),
         ('#b8902c', 'Academy plaza', 'Scholars, jurists and students.', ''),
         ('#5a56a8', 'Imperial skyline', 'The court and the officials of the state.', ''),
         ('#8a5a36', 'Works', 'No one lives here. Bronze automata work here', 'and stand in their halls at night.')]
y0 = HEAD + PH + 22
for i, (col, name, l1, l2) in enumerate(cards):
    x = 18 + (i % 4) * 420; y = y0 + (i // 4) * 134
    rect(x, y, 404, 118, '#2b2230'); rect(x, y, 10, 118, col)
    text(x + 26, y + 34, name, 21, bold=True, box=False); text(x + 26, y + 66, l1, 16, '#e8dcc6', box=False)
    if l2: text(x + 26, y + 92, l2, 16, '#e8dcc6', box=False)
ns['surf'].write_to_png(sys.argv[1])
