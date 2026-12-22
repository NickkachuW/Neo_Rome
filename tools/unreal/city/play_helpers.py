"""Neo Rome play helpers, run by Unreal's Python at startup (development runs only: play.bat, or Play in the editor).

  F            fly on / off          (flying: Space up, C or Left Ctrl down, Left Shift fast)
  M            mark this spot        (adds a line to marks/marks.jsonl beside the project and saves a picture there)
  Tab          the menu              (time of day, haze, fog, speeds, places: nr_menu.py)
  [  ]         earlier / later       (hold to run the clock)
  -  =         less / more haze
  Left Shift   run

Does nothing until a player character exists, so it is harmless in the editor and in the build scripts.

NR_TOUR=<file.json> plays without hands: for each stop {"name", "x", "z", "y", "yaw", "pitch", "hour"} (the web game's
Copy position values) it puts a camera there, saves <name>.png and the frame rate beside the file, then lets the player
drop there and notes the height of the floor it lands on; tour_result.json holds it all, and the game closes at the end.
"""
import os, json, math, time, glob, shutil, sys, traceback
import unreal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nr_menu
import nr_time

PROJ = os.path.normpath(unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_dir()))
MARKS = os.path.normpath(os.path.join(PROJ, '..', 'marks'))
SHOTS = os.path.join(PROJ, 'Saved', 'Screenshots')
TOUR = os.environ.get('NR_TOUR')

LOWEST = -3000.0                          # cm: lower than any metro floor
FAST = 5.0                                # Shift, times the speed in the menu
S = {'char': None, 'search': 0.0, 'down': {}, 'fly': False, 'errs': {}, 'stood': [], 'stood_at': 0.0, 'first': None, 't': 0.0, 'pending': [], 'menu': None, 'set': None}


def note(*a):
    try:
        os.makedirs(MARKS, exist_ok=True)
        with open(os.path.join(MARKS, 'helper.log'), 'a') as f:
            f.write(time.strftime('%H:%M:%S ') + ' '.join(str(x) for x in a) + '\n')
    except Exception:
        pass


def key(name):
    k = unreal.Key()
    try:
        k.set_editor_property('key_name', name)
    except Exception:
        k.import_text(name)
    return k


KEYS = {n: key(n) for n in ('F', 'M', 'SpaceBar', 'C', 'LeftControl', 'LeftShift', 'LeftBracket', 'RightBracket', 'Hyphen', 'Equals', 'Tab',
                           'Up', 'Down', 'Left', 'Right', 'Enter')}


def find_char():
    for c in unreal.ObjectIterator(unreal.Character):
        try:
            if c.get_name().startswith('Default__') or c.get_world() is None:
                continue
            pc = c.get_controller()
            if pc and isinstance(pc, unreal.PlayerController):
                return c
        except Exception:
            continue
    return None


def say(c, text, secs=3.0):
    try:
        unreal.SystemLibrary.print_string(c, text, True, False, unreal.LinearColor(1.0, 0.85, 0.3, 1.0), secs)
    except Exception:
        pass


def set_fly(c, on):
    cm = c.get_editor_property('character_movement')
    if on:
        cm.set_editor_property('braking_deceleration_flying', 6000.0)
        cm.set_movement_mode(unreal.MovementMode.MOVE_FLYING)
    else:
        cm.set_movement_mode(unreal.MovementMode.MOVE_FALLING)
    S['fly'] = on
    say(c, 'Flying ON  (Space up, C down, Shift fast)' if on else 'Flying off')


def go(c, menu):
    """To a place from the list, flying, so nothing falls before the ground is there."""
    p, menu.goto = menu.goto, None
    set_fly(c, True)
    c.set_actor_location(unreal.Vector(p['x'] * 100, p['z'] * 100, p['y'] * 100 + 100), False, True)
    c.get_controller().set_control_rotation(unreal.Rotator(0, math.degrees(p.get('pitch', 0)), math.degrees(p['yaw'])))
    if 't' in p:
        menu.put({'hour': p['t']})


def mark(c):
    os.makedirs(MARKS, exist_ok=True)
    path = os.path.join(MARKS, 'marks.jsonl')
    n = 1
    if os.path.exists(path):
        with open(path) as f:
            n = sum(1 for line in f if line.strip()) + 1
    p = c.get_actor_location()
    r = c.get_controller().get_control_rotation()
    gx, gz, gy = p.x / 100.0, p.y / 100.0, p.z / 100.0     # the browser game's x, z (south) and height, metres
    rec = {
        'n': n, 'time': time.strftime('%Y-%m-%d %H:%M:%S'),
        'game': {'x': round(gx, 2), 'z': round(gz, 2), 'y': round(gy - 0.9, 2)},
        'tile': int(gz // 400) * 8 + int(gx // 400),
        'look': {'pitch': round(r.pitch, 1), 'yaw': round(r.yaw, 1)},
        'flying': S['fly'],
        'hour': round(S['menu'].v['hour'], 2), 'haze': round(S['menu'].v['haze']),
        'goto': 'BugItGo %.0f %.0f %.0f %.1f %.1f 0' % (p.x, p.y, p.z, r.pitch, r.yaw),
        'picture': 'mark_%03d.png' % n,
    }
    with open(path, 'a') as f:
        f.write(json.dumps(rec) + '\n')
    before = set(glob.glob(os.path.join(SHOTS, '**', '*.png'), recursive=True))
    unreal.SystemLibrary.execute_console_command(c, 'Screenshot')
    S['pending'].append((S['t'], before, os.path.join(MARKS, rec['picture'])))
    say(c, 'Marked spot #%d' % n)
    note('mark', n, rec['goto'])


def collect_pictures():
    keep = []
    for t0, before, dest in S['pending']:
        new = [f for f in glob.glob(os.path.join(SHOTS, '**', '*.png'), recursive=True) if f not in before]
        if new and S['t'] - t0 > 1.0:
            try:
                shutil.move(max(new, key=os.path.getmtime), dest)
            except Exception as e:
                note('picture not moved', e)
        elif S['t'] - t0 < 15.0:
            keep.append((t0, before, dest))
        else:
            note('no picture appeared for', dest)
    S['pending'] = keep


T = {'i': 0, 'at': None, 'cam': None, 'frames': [], 'out': [], 'stops': None}
LOOK, DROP = 7.0, 9.5                      # seconds at a stop: picture taken, then dropped and measured


def tour(c, dt):
    w, pc = c.get_world(), c.get_controller()
    folder = os.path.dirname(TOUR)
    if T['stops'] is None:
        with open(TOUR, encoding='utf-8') as f:
            T['stops'] = json.load(f)
        unreal.SystemLibrary.execute_console_command(c, 't.MaxFPS 0')
        unreal.SystemLibrary.execute_console_command(c, 'r.VSync 0')
        unreal.SystemLibrary.execute_console_command(c, 'DisableAllScreenMessages')
        # 5.9's Python cannot spawn into a running game: the level step placed this camera
        T['cam'] = unreal.GameplayStatics.get_all_actors_with_tag(w, 'NR_TourCam')[0]
        cc = T['cam'].get_component_by_class(unreal.CameraComponent)
        cc.set_editor_property('constrain_aspect_ratio', False)
        T['cc'] = cc
        T['t0'] = S['t']
    if S['t'] - T['t0'] < 20:               # shaders and textures first
        return
    if T['i'] >= len(T['stops']):
        with open(os.path.join(folder, 'tour_result.json'), 'w', encoding='utf-8') as f:
            json.dump(T['out'], f, indent=1)
        note('tour done')
        unreal.SystemLibrary.quit_game(c, pc, unreal.QuitPreference.QUIT, False)
        T['i'] = -10 ** 9
        return
    if T['i'] < 0:
        return
    s = T['stops'][T['i']]
    p = unreal.Vector(s['x'] * 100, s['z'] * 100, s['y'] * 100)
    if T['at'] is None:
        T['at'], T['frames'], T['step'] = S['t'], [], 0
        S['menu'].put(dict(nr_menu.START, hour=s.get('hour', 12.0), haze=s.get('haze', 15.0), river=s.get('river', 0.0), cloud=s.get('cloud', 0.0)))
        if bool(s.get('menu')) != S['menu'].open:
            S['menu'].toggle()
        T['cam'].set_actor_location_and_rotation(p + unreal.Vector(0, 0, 170), unreal.Rotator(0, math.degrees(s.get('pitch', 0)), math.degrees(s['yaw'])), False, True)
        # the web game: eyes 1.7 m up, 68 degrees high, which is 100.3 wide at 16:9
        T['cc'].set_editor_property('field_of_view', s.get('fov', 100.3))
        pc.set_view_target_with_blend(T['cam'], 0.0)
        set_fly(c, True)
        c.set_actor_location(unreal.Vector(p.x, p.y, p.z), False, True)
        c.set_actor_hidden_in_game(True)
        return
    if T.get('fly'):
        c.set_actor_hidden_in_game(False)
        if S['menu'].open:                  # an open menu keeps the player still
            S['menu'].toggle()
        flying(c, dict(dict.fromkeys(KEYS, False), SpaceBar=True), lambda n: False)
        if S['t'] - T['fly']['t'] < 2.0:
            return
        T['out'][-1]['flown_up'] = round((c.get_actor_location().z - T['fly']['from']) / 100, 2)
        T['fly'] = None
        T['i'] += 1
        T['at'] = None
        return
    age = S['t'] - T['at']
    if 3.5 < age < LOOK - 1:
        T['frames'].append(dt)
    if age > LOOK - 1 and T['step'] == 0:
        T['step'] = 1
        if s.get('menu'):                   # the game's own screenshot with the menu in it
            unreal.SystemLibrary.execute_console_command(c, 'Shot showui filename="%s"' % os.path.join(folder, s['name'] + '.png').replace(os.sep, '/'))
            return
        unreal.SystemLibrary.execute_console_command(c, 'HighResShot 1600x900 filename="%s"' % os.path.join(folder, s['name'] + '.png').replace(os.sep, '/'))
    if age > LOOK and T['step'] == 1:
        T['step'] = 2
        c.get_editor_property('character_movement').set_movement_mode(unreal.MovementMode.MOVE_FALLING)
        S['fly'] = False
    if age > DROP:
        q, fr = c.get_actor_location(), sorted(T['frames'])
        T['out'].append({'name': s['name'], 'fps': round(len(fr) / max(1e-6, sum(fr))), 'slow_ms': round(1000 * fr[int(len(fr) * 0.99)], 1) if fr else None,
                         'floor': round(q.z / 100 - 0.9, 2), 'moved': round(math.hypot(q.x - p.x, q.y - p.y) / 100, 2),
                         'mode': c.get_editor_property('character_movement').get_editor_property('movement_mode').name})
        if s.get('fly'):                    # then F and Space, through the same code as the keys, for two seconds
            T['fly'] = {'t': S['t'], 'from': q.z}
            flying(c, dict(dict.fromkeys(KEYS, False), F=True), lambda n: n == 'F')
            return
        T['i'] += 1
        T['at'] = None


def part(name, fn, *a):
    """One part of a frame: if it fails the others still work, and helper.log says why (three times at most)."""
    try:
        return fn(*a)
    except Exception:
        n = S['errs'][name] = S['errs'].get(name, 0) + 1
        if n <= 3:
            note('error in', name, traceback.format_exc())


def flying(c, down, hit):
    if hit('F'):
        set_fly(c, not S['fly'])
        note('fly', S['fly'], c.get_actor_location())
    if S['fly']:
        cm = c.get_editor_property('character_movement')
        if cm.get_editor_property('movement_mode') != unreal.MovementMode.MOVE_FLYING:
            cm.set_movement_mode(unreal.MovementMode.MOVE_FLYING)
        speed = S['menu'].v['fly'] if S['menu'] else 18.0
        cm.set_editor_property('max_fly_speed', speed * 100 * (FAST if down['LeftShift'] else 1.0))
        up = (1.0 if down['SpaceBar'] else 0.0) - (1.0 if (down['C'] or down['LeftControl']) else 0.0)
        if up:
            c.add_movement_input(unreal.Vector(0.0, 0.0, 1.0), up, False)


def rescue(c):
    """Fallen through a hole in the city: back to the last place you stood, and a line in the log to find the hole."""
    p, mode = c.get_actor_location(), c.get_editor_property('character_movement').get_editor_property('movement_mode')
    if mode == unreal.MovementMode.MOVE_WALKING:
        if S['t'] - S['stood_at'] > 1.0:
            S['stood_at'] = S['t']
            S['stood'] = S['stood'][-4:] + [p]
    elif mode == unreal.MovementMode.MOVE_FALLING and p.z < LOWEST and not TOUR:
        back = S['stood'][0] if S['stood'] else S['first']
        note('fell out of the city at', round(p.x / 100, 1), round(p.y / 100, 1), 'put back at', back)
        set_fly(c, True)                    # flying: the floor there may be the one that failed
        c.set_actor_location(back + unreal.Vector(0, 0, 300), False, True)
        say(c, 'You fell through the city: put back, flying. F to walk again.', 6.0)


def weather(c, down, hit, dt):
    menu = S['menu']
    if menu is None:
        return
    v = menu.v
    run = down['RightBracket'] - down['LeftBracket']
    mist = down['Equals'] - down['Hyphen']
    if run or mist:
        menu.put({'hour': (v['hour'] + run * 1.5 * dt) % 24, 'haze': min(100.0, max(0.0, v['haze'] + mist * 40 * dt))})
        say(c, '%02d:%02d   haze %d %%' % (int(v['hour']), int(v['hour'] % 1 * 60), v['haze']), 0.0)
    if hit('Tab'):
        menu.toggle()
    menu.tick(dt, down)
    if menu.goto:
        go(c, menu)
    now = (round(v['hour'] * 30), round(v['haze']), round(v['river']), round(v['cloud']))
    if S['set'] != now:                     # every two minutes of the clock is smooth enough
        S['set'] = now
        nr_time.apply(c.get_world(), v['hour'], v['haze'], v['river'], v['cloud'])
    move = c.get_editor_property('character_movement')
    speed = v['walk'] * 100 * (2.0 if down['LeftShift'] else 1.0)
    if abs(move.get_editor_property('max_walk_speed') - speed) > 1:
        move.set_editor_property('max_walk_speed', speed)


def player():
    c = S['char']
    try:
        if c is not None and c.get_controller() is not None:
            return c
    except Exception:
        pass
    S['char'] = None
    if S['t'] - S['search'] < 1.0:
        return None
    S['search'] = S['t']
    c = find_char()
    if c is not None:
        S.update(char=c, fly=False, set=None, menu=None, stood=[], first=c.get_actor_location(), down={})
        note('player found', c.get_name(), S['first'])
        say(c, 'Tab: menu     F: fly     M: mark this spot', 8.0)
        S['menu'] = part('menu', nr_menu.Menu, c, note)
    return c


def tick(dt):
    S['t'] += dt
    c = part('player', player)
    if c is None:
        return
    pc = c.get_controller()
    down = part('keys', lambda: {n: bool(pc.is_input_key_down(k)) for n, k in KEYS.items()})
    if down is None:
        return
    before = S['down']
    S['down'] = down
    hit = lambda n: down[n] and not before.get(n)
    part('flying', flying, c, down, hit)
    part('rescue', rescue, c)
    part('weather', weather, c, down, hit, dt)
    if TOUR:
        part('tour', tour, c, dt)
    if hit('M'):
        part('mark', mark, c)
    if S['pending']:
        part('pictures', collect_pictures)


note('helper loaded')
unreal.register_slate_post_tick_callback(tick)
