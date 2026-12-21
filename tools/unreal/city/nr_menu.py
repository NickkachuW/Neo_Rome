"""Neo Rome in Unreal: the menu in the running game (Tab), made by script.

Sliders for time of day, clock speed, haze, river fog, low cloud, walking and flying speed; buttons for ready-made
moments and for the places in places.json. Python cannot make a widget tree from nothing, so an empty copy of any
widget blueprint with an overlay at its root (the third-person template brings some for touch screens) is refilled.
Values are read back every frame; nothing here depends on delegates. The settings stay in menu.json beside the project."""
import json
import os

import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
KEEP = os.path.normpath(os.path.join(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()), '..', 'menu.json'))
# name, label, lowest, highest, how the value reads
SLIDERS = [
    ('hour', 'Time of day', 0.0, 24.0, lambda v: '%02d:%02d' % (int(v) % 24, int(v % 1 * 60))),
    ('clock', 'Clock runs', 0.0, 60.0, lambda v: 'stopped' if v < 1 else '%d min a second' % v),
    ('haze', 'Haze', 0.0, 100.0, lambda v: '%d %%' % v),
    ('river', 'River fog', 0.0, 100.0, lambda v: '%d %%' % v),
    ('cloud', 'Low cloud', 0.0, 100.0, lambda v: '%d %%' % v),
    ('walk', 'Walking speed', 2.0, 15.0, lambda v: '%.0f km/h' % (v * 3.6)),
    ('fly', 'Flying speed', 5.0, 150.0, lambda v: '%.0f km/h' % (v * 3.6)),
]
START = {'hour': 12.0, 'clock': 0.0, 'haze': 15.0, 'river': 0.0, 'cloud': 0.0, 'walk': 5.0, 'fly': 18.0}
MOMENTS = [
    ('Morning mist', {'hour': 7.0, 'haze': 35.0, 'river': 70.0, 'cloud': 0.0}),
    ('Clear noon', {'hour': 12.0, 'haze': 8.0, 'river': 0.0, 'cloud': 0.0}),
    ('Golden hour', {'hour': 17.3, 'haze': 25.0, 'river': 0.0, 'cloud': 0.0}),
    ('Dusk', {'hour': 18.6, 'haze': 30.0, 'river': 20.0, 'cloud': 0.0}),
    ('Night', {'hour': 22.0, 'haze': 20.0, 'river': 0.0, 'cloud': 0.0}),
    ('Fogbound', {'hour': 9.0, 'haze': 85.0, 'river': 90.0, 'cloud': 60.0}),
]
INK, PAPER = unreal.LinearColor(0.95, 0.88, 0.72, 1), unreal.LinearColor(0.02, 0.018, 0.015, 0.86)


def widget_classes():
    """The classes of the project's widget blueprints."""
    ar = unreal.AssetRegistryHelpers.get_asset_registry()
    for a in ar.get_assets_by_path('/Game', recursive=True):
        if str(a.asset_class_path.asset_name) == 'WidgetBlueprint':
            c = unreal.load_class(None, '%s.%s_C' % (a.package_name, a.asset_name))
            if c:
                yield c


class Menu:
    def __init__(self, char, note):
        self.char, self.note = char, note
        self.v = dict(START)
        try:
            with open(KEEP, encoding='utf-8') as f:
                self.v.update({k: float(x) for k, x in json.load(f).items() if k in START})
        except (OSError, ValueError):
            pass
        self.open, self.rows, self.buttons, self.held, self.shown = False, {}, [], None, {}
        self.goto = None
        self.root = self.make()

    # ---- building it
    def new(self, cls):
        return unreal.new_object(cls, self.tree)

    def text(self, s, size=15, color=INK):
        t = self.new(unreal.TextBlock)
        t.set_text(s)
        f = t.get_editor_property('font')
        f.set_editor_property('size', size)
        t.set_font(f)
        t.set_color_and_opacity(unreal.SlateColor(color))
        return t

    def button(self, label, action):
        b = self.new(unreal.Button)
        b.set_background_color(unreal.LinearColor(0.25, 0.2, 0.12, 1))
        b.add_child(self.text(label, 12))
        self.buttons.append((b, action))
        return b

    def make(self):
        root = None
        for cls in widget_classes():
            # 5.9's Python has no widget create(): a bare object, which builds its widget tree when it goes on screen
            w = unreal.new_object(cls, unreal.GameplayStatics.get_game_instance(self.char))
            w.set_owning_player(self.char.get_controller())
            w.add_to_viewport(50)
            for c in unreal.ObjectIterator(unreal.Overlay):
                if c.get_typed_outer(unreal.UserWidget) == w and c.get_parent() is None:
                    root = c
                    break
            if root:
                break
            w.remove_from_parent()
        if not root:
            self.note('menu: no widget blueprint with an overlay at its root found')
            return None
        self.tree = root.get_outer()
        root.clear_children()
        frame = self.new(unreal.Border)
        frame.set_brush_color(PAPER)
        frame.set_padding(unreal.Margin(24, 18, 24, 18))
        slot = root.add_child_to_overlay(frame)
        slot.set_horizontal_alignment(unreal.HorizontalAlignment.H_ALIGN_LEFT)
        slot.set_vertical_alignment(unreal.VerticalAlignment.V_ALIGN_TOP)
        slot.set_padding(unreal.Margin(40, 40, 0, 0))
        cols = self.new(unreal.HorizontalBox)
        frame.add_child(cols)
        left, right = self.new(unreal.VerticalBox), self.new(unreal.VerticalBox)
        for col in (left, right):
            cols.add_child_to_horizontal_box(col).set_padding(unreal.Margin(0, 0, 28, 0))
        left.add_child(self.text('NEO ROME', 24))
        for name, label, lo, hi, _ in SLIDERS:
            t = self.text(label)
            left.add_child_to_vertical_box(t).set_padding(unreal.Margin(0, 10, 0, 2))
            box = self.new(unreal.SizeBox)
            box.set_width_override(360)
            s = self.new(unreal.Slider)
            s.set_value((self.v[name] - lo) / (hi - lo))
            box.add_child(s)
            left.add_child(box)
            self.rows[name] = (t, s)
        moments = self.new(unreal.UniformGridPanel)
        for i, (label, vals) in enumerate(MOMENTS):
            moments.add_child_to_uniform_grid(self.button(label, lambda vals=vals: self.put(vals)), i // 3, i % 3)
        left.add_child_to_vertical_box(moments).set_padding(unreal.Margin(0, 16, 0, 0))
        right.add_child(self.text('Go to', 18))
        size = self.new(unreal.SizeBox)
        size.set_width_override(420)
        size.set_height_override(480)
        scroll = self.new(unreal.ScrollBox)
        size.add_child(scroll)
        right.add_child(size)
        try:
            with open(os.path.join(HERE, 'places.json'), encoding='utf-8') as f:
                places = json.load(f)
        except OSError:
            places = []
        for p in places:
            scroll.add_child(self.button(p['n'], lambda p=p: setattr(self, 'goto', p)))
        self.note('menu made, places', len(places))
        w.set_visibility(unreal.SlateVisibility.COLLAPSED)
        return w

    # ---- using it
    def put(self, vals):
        self.v.update(vals)
        for name, _, lo, hi, _ in SLIDERS:
            if name in vals and self.rows:
                self.rows[name][1].set_value((self.v[name] - lo) / (hi - lo))

    def toggle(self):
        if not self.root:
            return
        self.open = not self.open
        pc = self.char.get_controller()
        self.root.set_visibility(unreal.SlateVisibility.VISIBLE if self.open else unreal.SlateVisibility.COLLAPSED)
        pc.set_editor_property('show_mouse_cursor', self.open)
        L = unreal.WidgetLibrary
        if self.open:
            L.set_input_mode_game_and_ui_ex(pc, self.root, unreal.MouseLockMode.DO_NOT_LOCK, False)
        else:
            L.set_input_mode_game_only(pc)
            try:
                with open(KEEP, 'w', encoding='utf-8') as f:
                    json.dump(self.v, f)
            except OSError as e:
                self.note('menu settings not saved', e)

    def tick(self, dt):
        """Read the sliders and buttons, run the clock, write the labels."""
        v = self.v
        if self.open:
            for name, _, lo, hi, _ in SLIDERS:
                now = lo + self.rows[name][1].get_value() * (hi - lo)
                if abs(now - v[name]) > (hi - lo) * 1e-4:
                    v[name] = now
            down = next((i for i, (b, _) in enumerate(self.buttons) if b.is_pressed()), None)
            if down is None and self.held is not None and self.buttons[self.held][0].is_hovered():
                self.buttons[self.held][1]()  # let go on the button
            self.held = down
        if v['clock'] >= 1:
            self.put({'hour': (v['hour'] + v['clock'] / 60 * dt) % 24})
        if self.open:
            for name, label, _, _, read in SLIDERS:
                s = '%s   %s' % (label, read(v[name]))
                if self.shown.get(name) != s:
                    self.shown[name] = s
                    self.rows[name][0].set_text(s)
