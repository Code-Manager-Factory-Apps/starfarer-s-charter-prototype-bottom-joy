/**
 * Narrative content, planet decision sequences, in-flight space events,
 * and conditional card resolution for Starfarer's Charter.
 */

export const INTRO_COPY = {
  briefingTitle: "Starfarer's Charter: Vela Reach",
  briefingProse:
    'Welcome aboard the independent cutter Kestrel-7. You hold a provisional Starfarer\'s Charter in the Vela Reach sector, where three charted worlds, drifting iron asteroids, and an ancient Jump Gate orbit a quiet amber dwarf. Steer using the virtual joystick pad in the bottom-left corner—drag to turn your prow and fire your main thruster, or release to glide on inertia. Use the bottom-right buttons to FIRE weapons, LAND when near a planet, or trigger a short BOOST. On desktop, WASD or arrow keys also steer, Space fires, E lands, and F opens Fleet.',
  howToTitle: 'Flight & Charter Controls',
  howToProse:
    'Bottom-left joystick: drag the thumb nub to aim your heading and control thrust; releasing lets Kestrel-7 coast smoothly. Bottom-right buttons: FIRE engages locked targets, LAND docks when you are within port range, and BOOST gives a brief thruster surge. Desktop shortcuts: WASD or Arrows to fly, Space to fire, E to land, F for Fleet. Tap any enemy ship to lock targets, and watch the top-right scanner for planets (teal), the Jump Gate (violet), and raider skirmishes (red).'
};

const REVISIT_COPY = {
  kepler: {
    title: 'Kepler Reach Remembers You',
    prose:
      'Port control waves Kestrel-7 through the copper dust lanes without a second hail. Dockhands still talk of your charter decisions along the terraced domes, and the archive desk keeps your berth clear whenever you return for supplies or news.',
    flagNotes: {
      kepler_orla_favour: 'Merchant-captain Orla Soren sends a fresh crate of transit charts to your airlock.',
      bounty_signed: 'The harbourmaster taps the bounty slate, waiting on word from the Skirmish Beacon.',
      stranded_pilot_rescued: 'Pilot Jax Mercer\'s old dockmates salute as your cutter settles onto the pad.'
    }
  },
  tinkers: {
    title: "Tinker's Yard Welcomes You Back",
    prose:
      'Gantry arcs flare across the welded freighter ring as Forewoman Brenna clears a drydock slip for your cutter. The foundry remembers your dealings here, and its scout-hull berths remain open whenever your charter has room and coin.',
    flagNotes: {
      yard_discount: 'Because of your standing at the Yard, scout hulls are discounted to 100 Credits.',
      used_gun_fitted: 'Pike waves a wrench from the crane rail, admiring his coil cannon on your prow.'
    }
  },
  vespera: {
    title: 'Vespera Outpost Holds Your Signal',
    prose:
      'The frost-rimmed dish array dips in quiet recognition as Kestrel-7 settles onto the slate-blue ice. Commander Sera keeps a pot of bitter chicory tea warm in the cupola and leaves the listening desk open to your charter.',
    flagNotes: {
      vespera_wing_joined: 'Your ice-scout wingman\'s empty cradle sits dusted with frost beside the airlock.',
      vespera_endorsed: 'The frost-star seal on your charter draws respectful nods from the watch crew.'
    }
  }
};

export const PLANET_SEQUENCES = {
  kepler: [
    {
      id: 'kepler_inspection',
      title: 'The Harbourmaster\'s Slate',
      prose:
        'Harbourmaster Vane steps through your airlock with a brass manifest slate, copper dust still clinging to his coat. He eyes the scorch marks along Kestrel-7\'s dorsal plating and taps his stylus against your provisional charter seal, asking how an untested cutter plans to pay its dockage in Kepler Reach.',
      choices: [
        {
          id: 'pay_tariff',
          label: 'Pay the standard customs tariff',
          reply:
            'Vane stamps your manifest without a word and pockets the scrip, clearing your berth for full port access.',
          effects: {
            credits: -20,
            glory: 3,
            flags: { kepler_clean_manifest: true },
            log: {
              kind: 'charter',
              title: 'Clean Manifest at Kepler',
              detail: 'Paid standard customs tariff to Harbourmaster Vane.',
              origin: 'Kepler Reach'
            }
          }
        },
        {
          id: 'assert_charter',
          label: 'Invoke frontier charter privilege',
          requires: { glory: 12 },
          reply:
            'Vane checks your sector commendations, snaps a crisp salute, and waives the dockage fee with a courier stipend.',
          effects: {
            credits: 15,
            glory: 5,
            flags: { kepler_clean_manifest: true },
            log: {
              kind: 'charter',
              title: 'Charter Privilege Honoured',
              detail: 'Harbourmaster Vane waived fees in recognition of your Glory.',
              origin: 'Kepler Reach'
            }
          }
        },
        {
          id: 'slip_bribe',
          label: 'Slip a quiet dockside bribe',
          reply:
            'Vane slides the coin into his cuff and turns away, though nearby deckhands mutter about bought seals.',
          effects: {
            credits: -10,
            glory: -2,
            flags: { kepler_bribed_customs: true },
            log: {
              kind: 'charter',
              title: 'Quiet Dockside Arrangement',
              detail: 'Bribed Kepler customs for a fast clearance.',
              origin: 'Kepler Reach'
            }
          }
        }
      ]
    },
    {
      id: 'kepler_trader',
      title: 'Orla Soren\'s Sealed Charts',
      prose:
        'Beside the pressurized spice cisterns, merchant-captain Orla Soren flags you down under a flickering amber lamp. Her bulk freighter is grounded for valve repairs, and she needs a nimble cutter to carry sealed archival charts toward Tinker\'s Yard before the foundry guild closes its quarterly ledger.',
      choices: [
        {
          id: 'carry_charts',
          label: 'Carry her sealed charts on trust',
          reply:
            'Orla presses a waxed canister and a handful of transit scrip into your palm, promising her foundry contacts will remember the favour.',
          effects: {
            credits: 25,
            glory: 3,
            flags: { kepler_orla_favour: true },
            log: {
              kind: 'favour',
              title: 'Favour Owed by Orla Soren',
              detail: 'Agreed to carry sealed charts; Orla promised goodwill at Tinker\'s Yard.',
              origin: 'Kepler Reach'
            }
          }
        },
        {
          id: 'demand_salvage',
          label: 'Demand double fee upfront',
          reply:
            'Orla counts out heavy coin with a tight jaw, swearing she will handle her own dispatches next season.',
          effects: {
            credits: 40,
            glory: -2,
            flags: { kepler_orla_rivalry: true },
            log: {
              kind: 'charter',
              title: 'Hard Bargain with Orla Soren',
              detail: 'Extracted double courier pay at Kepler Reach.',
              origin: 'Kepler Reach'
            }
          }
        },
        {
          id: 'decline_charts',
          label: 'Decline and keep your hold clear',
          reply:
            'You bow out cleanly. Orla nods, respecting a captain who knows their tonnage limits.',
          effects: {
            glory: 2
          }
        }
      ]
    },
    {
      id: 'kepler_stranded_pilot',
      title: 'The Stranded Pilot',
      prose:
        'Near the magnetic cargo winches, a soot-streaked pilot named Jax Mercer sits on a dented oxygen crate with a cracked flight visor in his lap. His scout rig burned a bearing in the outer belt, and he asks for berth and rations until he can reach another port.',
      choices: [
        {
          id: 'rescue_jax',
          label: 'Grant Jax berth and rations',
          reply:
            'Jax stows his flight bag in your forward locker and swears his old squadron codes are yours whenever you need a vouch.',
          effects: {
            credits: -15,
            glory: 5,
            flags: { stranded_pilot_rescued: true },
            log: {
              kind: 'promise',
              title: 'Rescued Pilot Jax Mercer',
              detail: 'Gave Jax berth and rations at Kepler; he owes your charter a favour.',
              origin: 'Kepler Reach'
            }
          }
        },
        {
          id: 'hire_deckhand',
          label: 'Put him to work on deck',
          reply:
            'Jax patches two leaky coolant seals and pays his keep in salvaged fuses before signing off at the upper concourse.',
          effects: {
            credits: 10,
            glory: 2,
            flags: { stranded_pilot_deckhand: true }
          }
        },
        {
          id: 'leave_jax',
          label: 'Leave him to the port labour pool',
          reply:
            'You step past without breaking stride. Dockhands watch in silence as Jax shoulders his crate alone.',
          effects: {
            glory: -3,
            flags: { stranded_pilot_left: true }
          }
        }
      ]
    },
    {
      id: 'kepler_raider_rumour',
      title: 'Whispers by the Relay',
      prose:
        'Inside the copper-lit taproom above Bay Four, off-duty relay technicians lean over cold mugs and trade low warnings. Crimson-hulled corsairs have been lurking near the Skirmish Beacon, spoofing distress frequencies to draw lone cutters into crossfire before their escorts can react.',
      choices: [
        {
          id: 'buy_telemetry',
          label: 'Buy the relay blind-spot logs',
          reply:
            'A technician slides a scarred data wafer across the table, marking every sensor shadow around the beacon.',
          effects: {
            credits: -20,
            glory: 4,
            flags: { raider_telemetry: true },
            log: {
              kind: 'intel',
              title: 'Raider Blind-Spot Telemetry',
              detail: 'Purchased relay logs mapping corsair ambush lanes near the Skirmish Beacon.',
              origin: 'Kepler Reach'
            }
          }
        },
        {
          id: 'rally_captains',
          label: 'Rally captains to share patrols',
          requires: { glory: 14 },
          reply:
            'Three independent skippers raise their mugs to your charter, pooling their sensor sweeps and gifting you a patrol stipend.',
          effects: {
            credits: 20,
            glory: 6,
            flags: { raider_telemetry: true, kepler_militia_allied: true },
            log: {
              kind: 'intel',
              title: 'Kepler Patrol Pact',
              detail: 'Rallied port captains and gained full raider blind-spot telemetry.',
              origin: 'Kepler Reach'
            }
          }
        },
        {
          id: 'top_shields',
          label: 'Keep counsel and charge shields',
          reply:
            'You listen quietly, return to Kestrel-7, and route dock power straight into your forward deflector grid.',
          effects: {
            shield: 15,
            glory: 1
          }
        }
      ]
    },
    {
      id: 'kepler_contract_board',
      title: 'The Archive Contract Board',
      prose:
        'Before your clamps release, the archive steward pins three brass-edged slips to the magnetic board. One offers a standing bounty on corsairs near the Skirmish Beacon; another seals a diplomatic dispatch pouch bound for Vespera Outpost; the third leaves your charter unbound.',
      choices: [
        {
          id: 'take_bounty',
          label: 'Sign the Corsair Bounty slip',
          reply:
            'The steward logs your transponder under active hunter-patrol orders and advances a modest munitions retainer.',
          effects: {
            credits: 35,
            glory: 6,
            flags: { bounty_signed: true },
            log: {
              kind: 'bounty',
              title: 'Kepler Corsair Bounty',
              detail: 'Accepted standing bounty on raiders operating near the Skirmish Beacon.',
              origin: 'Kepler Reach'
            }
          }
        },
        {
          id: 'take_courier',
          label: 'Take the Vespera courier pouch',
          reply:
            'You lock the ciphered pouch into your safe. Vespera\'s listeners will pay well once the seal arrives intact.',
          effects: {
            credits: 25,
            glory: 3,
            flags: { courier_run: true },
            log: {
              kind: 'promise',
              title: 'Archive Dispatches for Vespera',
              detail: 'Carrying sealed Archive dispatches to Vespera Outpost.',
              origin: 'Kepler Reach'
            }
          }
        },
        {
          id: 'fly_free',
          label: 'Decline the board and fly free',
          reply:
            'You leave the slips pinned to the iron slate, answering only to your own compass and fuel gauge.',
          effects: {
            glory: 2
          }
        }
      ]
    }
  ],

  tinkers: [
    {
      id: 'tinkers_haggle',
      title: 'Foundry Slip Rates',
      proseFn: (s) => {
        if (s.flags?.kepler_orla_favour) {
          return 'Because of your decision at Kepler Reach, Forewoman Brenna greets you by name beneath the gantry arcs and waves off the usual drydock surcharge. She taps a chalked ledger beside a row of scout hulls, ready to cut your charter a standing shipyard rate.';
        }
        return 'Forewoman Brenna sparks a welding torch off a salvaged frigate rib and quotes steep drydock rates for scout hulls and structural plating. Sparks rain past her mag-boots as she sizes up Kestrel-7, waiting to see whether you bargain like a trader or a pilot.';
      },
      choices: [
        {
          id: 'claim_yard_rate',
          label: 'Negotiate a standing fleet discount',
          resolve: (s) => {
            if (s.flags?.kepler_orla_favour) {
              return {
                reply:
                  'Because of your decision at Kepler Reach, Orla Soren\'s sealed charts clear your ledger—Brenna locks in a permanent 100-Credit scout hull rate and refunds your dockage.',
                effects: {
                  credits: 20,
                  glory: 4,
                  flags: { yard_discount: true },
                  log: {
                    kind: 'favour',
                    title: 'Foundry Discount Secured',
                    detail: 'Orla\'s favour earned you a permanent 100-Credit scout ship rate at Tinker\'s Yard.',
                    origin: "Tinker's Yard"
                  }
                }
              };
            }
            return {
              reply:
                'You put down a modest tooling deposit; Brenna chalks your cutter onto the preferred ledger for 100-Credit scout hulls.',
              effects: {
                credits: -20,
                glory: 2,
                flags: { yard_discount: true },
                log: {
                  kind: 'charter',
                  title: 'Foundry Discount Purchased',
                  detail: 'Secured a permanent 100-Credit scout ship rate at Tinker\'s Yard.',
                  origin: "Tinker's Yard"
                }
              }
            };
          }
        },
        {
          id: 'reputation_haggle',
          label: 'Press your sector reputation',
          requires: { glory: 14 },
          reply:
            'Brenna whistles at your charter record and slashes the scout hull price to 100 Credits on sheer respect.',
          effects: {
            glory: 4,
            flags: { yard_discount: true },
            log: {
              kind: 'charter',
              title: 'Foundry Discount by Renown',
              detail: 'Your Glory convinced Brenna to cut scout hull prices to 100 Credits.',
              origin: "Tinker's Yard"
            }
          }
        },
        {
          id: 'skip_haggle',
          label: 'Pay standard rates and move on',
          reply:
            'Brenna shrugs, chalks standard foundry pricing on your slip, and waves you toward the gantry bays.',
          effects: {
            glory: 1
          }
        }
      ]
    },
    {
      id: 'tinkers_used_gun',
      title: 'Pike\'s Coil Cannon',
      prose:
        'A grease-stained gunsmith named Pike taps a twin-linked coil cannon slung beneath a gantry crane. Its barrel housing is scarred from an old belt skirmish, yet the magnetic rails hum true, and he offers to bolt the assembly straight onto Kestrel-7\'s prow.',
      choices: [
        {
          id: 'buy_coil_gun',
          label: 'Buy and mount the coil cannon',
          requires: { credits: 35 },
          reply:
            'Pike\'s crew welds the mount in twenty minutes flat. Your flagship\'s guns jump in output and bite.',
          effects: {
            credits: -35,
            guns: 4,
            glory: 3,
            flags: { used_gun_fitted: true },
            log: {
              kind: 'upgrade',
              title: 'Fitted Twin Coil Cannon',
              detail: 'Mounted Pike\'s salvaged coil cannon onto Kestrel-7 (+4 Guns).',
              origin: "Tinker's Yard"
            }
          }
        },
        {
          id: 'barter_plating',
          label: 'Trade hull plating for the mount',
          reply:
            'You let Pike strip spare dorsal plates in exchange for the weapon. Your hull runs lighter, but your prow hits harder.',
          effects: {
            hull: -15,
            guns: 4,
            glory: 2,
            flags: { used_gun_fitted: true },
            log: {
              kind: 'upgrade',
              title: 'Bartered for Coil Cannon',
              detail: 'Traded dorsal hull plating for Pike\'s coil cannon (+4 Guns).',
              origin: "Tinker's Yard"
            }
          }
        },
        {
          id: 'keep_capacitors',
          label: 'Keep your current capacitor balance',
          reply:
            'Pike nods and tunes your shield emitters instead before swinging the cannon back onto the rack.',
          effects: {
            shield: 15,
            glory: 1
          }
        }
      ]
    },
    {
      id: 'tinkers_salvage',
      title: 'The Scrap Assay',
      prose:
        'Foundry scrappers sort through your aft cargo bin, weighing charred alloy struts and burnt-out navigation cores against crisp yard scrip. Beside the scale, a pair of refugee shuttle mechanics eye the same pile of ribs, hoping for enough metal to patch a cracked bulkhead.',
      choices: [
        {
          id: 'sell_bulk_scrap',
          label: 'Sell the salvage for yard scrip',
          reply:
            'The assayer stamps a heavy brass chit and counts out crisp foundry coin into your palm.',
          effects: {
            credits: 35,
            glory: 1
          }
        },
        {
          id: 'strip_cores',
          label: 'Extract precision nav-cores first',
          requires: { glory: 12 },
          reply:
            'Your practiced eye spots intact gyro-bearings inside the slag, fetching a handsome bonus from the instrument guild.',
          effects: {
            credits: 50,
            glory: 4,
            log: {
              kind: 'charter',
              title: 'Precision Salvage Assay',
              detail: 'Recovered intact nav-cores for a premium foundry payout.',
              origin: "Tinker's Yard"
            }
          }
        },
        {
          id: 'donate_alloy',
          label: 'Donate the alloy to refugee shuttles',
          reply:
            'The shuttle crews cheer as you wave off payment and toss in a spare seal kit for good measure.',
          effects: {
            credits: -10,
            glory: 6,
            flags: { yard_goodwill: true },
            log: {
              kind: 'favour',
              title: 'Refugee Bulkhead Donation',
              detail: 'Gave salvage alloy and seal kits to stranded shuttles at Tinker\'s Yard.',
              origin: "Tinker's Yard"
            }
          }
        }
      ]
    },
    {
      id: 'tinkers_drydock',
      title: 'Shakedown Calibration',
      prose:
        'As gantry clamps hiss open around Kestrel-7, Brenna\'s shift lead offers one final calibration before you clear the foundry ring. You can book a full hull-and-thruster tune, run live target drones with the yard gunners, or cast off immediately on cold inertia.',
      choices: [
        {
          id: 'hull_calibration',
          label: 'Run a full hull & thruster tune',
          reply:
            'Drydock torches seal hairline fractures along your keel while technicians balance your vernier nozzles.',
          effects: {
            credits: -15,
            hull: 25,
            glory: 2
          }
        },
        {
          id: 'target_drones',
          label: 'Test-fire against yard drones',
          reply:
            'Your gunners track three tumbling slag-drones cleanly, winning cheers over the open foundry channel.',
          effects: {
            shield: 15,
            glory: 4
          }
        },
        {
          id: 'cast_off_fast',
          label: 'Cast off and claim idle berth rebate',
          reply:
            'You clear the ring ahead of schedule, pocketing the unused drydock time rebate.',
          effects: {
            credits: 20,
            glory: 1
          }
        }
      ]
    }
  ],

  vespera: [
    {
      id: 'vespera_signal',
      title: 'The Ice Moon Pulse',
      proseFn: (s) => {
        if (s.flags?.courier_run) {
          return 'Because of your decision at Kepler Reach, the sealed Archive dispatches in your safe match Vespera\'s rotating dish array. Pale blue frost crackles across the listening dome as technicians ask you to help decode a repeating pulse echoing from the Rimward Jump Gate.';
        }
        return 'Vespera\'s dish array rotates through pale blue frost, catching a repeating telemetry pulse from the Rimward Jump Gate that no standard chart explains. Duty listeners huddle around the phosphor scope, asking if your cutter can help triangulate the ghost signal.';
      },
      choices: [
        {
          id: 'decode_pulse',
          label: 'Help triangulate the gate pulse',
          resolve: (s) => {
            if (s.flags?.courier_run) {
              return {
                reply:
                  'Because of your decision at Kepler Reach, your Archive cipher key unlocks the pulse header immediately, earning a generous listening-post bounty.',
                effects: {
                  credits: 40,
                  glory: 6,
                  flags: { vespera_pulse_logged: true },
                  log: {
                    kind: 'intel',
                    title: 'Decoded Jump Gate Pulse',
                    detail: 'Archive dispatches from Kepler unlocked Vespera\'s Jump Gate telemetry.',
                    origin: 'Vespera Outpost'
                  }
                }
              };
            }
            return {
              reply:
                'You cross-check bearings from Kestrel-7\'s nav-computer, pinning down the echo and earning a modest survey fee.',
              effects: {
                credits: 20,
                glory: 4,
                flags: { vespera_pulse_logged: true },
                log: {
                  kind: 'intel',
                  title: 'Logged Jump Gate Echo',
                  detail: 'Helped Vespera triangulate an anomalous pulse from the Rimward Jump Gate.',
                  origin: 'Vespera Outpost'
                }
              }
            };
          }
        },
        {
          id: 'boost_dish',
          label: 'Feed reactor power to the dish',
          reply:
            'Your shields dip as you shunt power into the frozen array, yet the crisp lock wins lasting respect from the crew.',
          effects: {
            shield: -15,
            glory: 6,
            flags: { vespera_reactor_boost: true }
          }
        },
        {
          id: 'stay_silent',
          label: 'Record the frequency quietly',
          reply:
            'You copy the raw waveform to your own logbook and accept a small fuel allowance.',
          effects: {
            credits: 10,
            glory: 1
          }
        }
      ]
    },
    {
      id: 'vespera_watch',
      title: 'Chicory Tea in the Cupola',
      prose:
        'Commander Sera pours bitter chicory tea in the frosted cupola, watching distant raider wakes flicker across the southern sector scope. She taps the glass over the Skirmish Beacon, noting how crimson corsairs slip past the ice moon whenever local patrols grow thin and asking what your charter has seen.',
      choices: [
        {
          id: 'share_telemetry',
          label: 'Share Kepler raider blind-spot logs',
          requires: { flag: 'raider_telemetry', flagLabel: 'Needs Kepler raider telemetry' },
          reply:
            'Sera overlays your blind-spot logs onto Vespera\'s scope, instantly exposing two corsair staging lanes and paying full intel bounty.',
          effects: {
            credits: 35,
            glory: 6,
            flags: { vespera_ally: true },
            log: {
              kind: 'intel',
              title: 'Vespera Scope Calibrated',
              detail: 'Shared Kepler telemetry with Commander Sera, exposing raider lanes.',
              origin: 'Vespera Outpost'
            }
          }
        },
        {
          id: 'sweep_rim',
          label: 'Pledge a southern perimeter sweep',
          reply:
            'Sera stamps your flight log with Vespera\'s watch seal and advances a patrol stipend for the southern rim.',
          effects: {
            credits: 25,
            glory: 4,
            flags: { vespera_ally: true }
          }
        },
        {
          id: 'rest_crew',
          label: 'Rest the crew and patch seals',
          reply:
            'You drink the hot chicory tea in peace while Vespera\'s ground crew tops off your shields and hull.',
          effects: {
            shield: 20,
            hull: 15
          }
        }
      ]
    },
    {
      id: 'vespera_recruit',
      title: 'A Wingman on the Ice',
      proseFn: (s) => {
        if (s.flags?.stranded_pilot_rescued) {
          return 'Because of your decision at Kepler Reach, Jax Mercer\'s transponder code precedes you to Vespera\'s ice-lock. A veteran scout pilot named Lyra Voss lowers her frost visor beside a nimble interceptor, ready to fly wingman under your charter without demanding a signing fee.';
        }
        return 'Beside the frosted airlock, a veteran scout pilot named Lyra Voss checks the seals on a nimble frost-painted interceptor. Her previous captain retired inward, and she is looking for a chartered commander steady enough to fly the Vela Reach rim.';
      },
      choices: [
        {
          id: 'recruit_lyra',
          label: 'Invite Lyra Voss into your fleet',
          resolve: (s) => {
            if (s.flags?.stranded_pilot_rescued) {
              return {
                reply:
                  'Because of your decision at Kepler Reach, Lyra waives her signing retainer on Jax\'s word and locks her interceptor into your wing.',
                effects: {
                  glory: 6,
                  recruit: {
                    name: 'Vespera Wing',
                    role: 'Ice-Scout',
                    hull: 70,
                    maxHull: 70,
                    guns: 10
                  },
                  flags: { vespera_wing_joined: true },
                  log: {
                    kind: 'fleet',
                    title: 'Lyra Voss Joined Fleet',
                    detail: 'Jax\'s vouch brought Vespera Wing into your charter without a signing fee.',
                    origin: 'Vespera Outpost'
                  }
                }
              };
            }
            return {
              reply:
                'You cover her docking balance and Lyra Voss brings Vespera Wing up onto your transponder net.',
              effects: {
                credits: -20,
                glory: 5,
                recruit: {
                  name: 'Vespera Wing',
                  role: 'Ice-Scout',
                  hull: 70,
                  maxHull: 70,
                  guns: 10
                },
                flags: { vespera_wing_joined: true },
                log: {
                  kind: 'fleet',
                  title: 'Recruited Vespera Wing',
                  detail: 'Hired Lyra Voss and her Ice-Scout interceptor at Vespera Outpost.',
                  origin: 'Vespera Outpost'
                }
              }
            };
          }
        },
        {
          id: 'hire_recon',
          label: 'Pay for her southern star-charts',
          reply:
            'Lyra stays grounded for the winter watch, but trades you a crisp sheaf of asteroid drift bearings.',
          effects: {
            credits: 20,
            glory: 2
          }
        },
        {
          id: 'wish_clear_skies',
          label: 'Wish her clear skies and hold course',
          reply:
            'You exchange crisp pilot salutes under the ice-lock floodlights and return to your bridge.',
          effects: {
            glory: 3
          }
        }
      ]
    },
    {
      id: 'vespera_ledger',
      title: 'The Frost-Star Seal',
      prose:
        'Before Kestrel-7 lifts off the slate-blue ice, Commander Sera brings out a ciphered charter endorsement stamped with Vespera\'s frost-star seal. She offers to file it directly with the sector registry or let you trade the cipher key to rimward brokers.',
      choices: [
        {
          id: 'file_endorsement',
          label: 'File the frost-star endorsement',
          reply:
            'Your charter standing rises across Vela Reach, and Vespera\'s watch logs a modest courier honourarium.',
          effects: {
            credits: 15,
            glory: 6,
            flags: { vespera_endorsed: true },
            log: {
              kind: 'charter',
              title: 'Frost-Star Endorsement',
              detail: 'Vespera Outpost formally endorsed your Starfarer\'s Charter.',
              origin: 'Vespera Outpost'
            }
          }
        },
        {
          id: 'sell_cipher_key',
          label: 'Trade the cipher key for scrip',
          reply:
            'Sera frowns slightly as you pocket the coin, though the outpost honours the bargain.',
          effects: {
            credits: 40,
            glory: -1
          }
        }
      ]
    }
  ]
};

export const SPACE_EVENT_CARDS = {
  distress_beacon: {
    id: 'distress_beacon',
    title: 'Distress Beacon',
    proseFn: (s) => {
      if (s.flags?.stranded_pilot_rescued) {
        return 'Because of your decision at Kepler Reach, Jax Mercer\'s old squadron frequency chimes urgently across your bridge console. Ahead, a cracked escape pod tumbles slowly through pale amber dust, its emergency strobe blinking an old merchant-guild callsign while stray micrometeorites ping against your deflector grid.';
      }
      return 'A cracked escape pod tumbles slowly through pale amber dust, its emergency strobe blinking an old merchant-guild code into the void. Your proximity scanner shows a faint life-sign still flickering inside the cabin, while stray micrometeorites ping softly against your forward deflector shield.';
    },
    choices: [
      {
        id: 'rescue_pod',
        label: 'Match vector and haul the survivor aboard',
        resolve: (s) => {
          if (s.flags?.stranded_pilot_rescued) {
            return {
              reply:
                'Because of your decision at Kepler Reach, the rescued pilot recognises Jax Mercer\'s vouch on your transponder and transfers a grateful guild reward.',
              effects: {
                credits: 45,
                glory: 7,
                flags: { beacon_saved: true },
                log: {
                  kind: 'event',
                  title: 'Squadron Survivor Rescued',
                  detail: 'Jax\'s vouch turned a routine pod rescue into a rich guild reward.',
                  origin: 'Deep Space'
                }
              }
            };
          }
          return {
            reply:
              'Gravel scuffs your forward shields during the grapple, yet you haul the grateful pilot aboard and collect a guild salvage bounty.',
            effects: {
              shield: -10,
              credits: 25,
              glory: 5,
              flags: { beacon_saved: true },
              log: {
                kind: 'event',
                title: 'Rescued Escape Pod',
                detail: 'Pulled a stranded guild pilot from a tumbling pod.',
                origin: 'Deep Space'
              }
            }
          };
        }
      },
      {
        id: 'strip_cell',
        label: 'Relay coordinates and salvage the pod cell',
        reply:
          'You beam the beacon\'s drift vector to Kepler control and siphon the pod\'s spare capacitor before moving on.',
        effects: {
          credits: 20,
          shield: 15,
          glory: -2
        }
      }
    ]
  },

  trader_hail: {
    id: 'trader_hail',
    title: 'Trader Hail',
    proseFn: (s) => {
      if (s.flags?.raider_telemetry) {
        return 'Because of your decision at Kepler Reach, your navigation console flags two raider blind spots ahead of a nervous bulk freighter. Its captain hails Kestrel-7 on tight-beam as it skirts the asteroid belt, asking for an escort past the Skirmish Beacon shadow.';
      }
      return 'A broad-beamed bulk freighter hails you on tight-beam as it skirts the inner asteroid belt with heavy ore barges in tow. Its captain\'s voice crackles with static, nervous about corsair blips drifting near the Skirmish Beacon and eager for a fast cutter\'s escort.';
    },
    choices: [
      {
        id: 'escort_freighter',
        label: 'Escort the freighter past the beacon',
        resolve: (s) => {
          if (s.flags?.raider_telemetry) {
            return {
              reply:
                'Because of your decision at Kepler Reach, your blind-spot telemetry steers the freighter cleanly around every ambush lane without taking a scratch.',
              effects: {
                credits: 45,
                glory: 7,
                flags: { trader_escorted: true },
                log: {
                  kind: 'event',
                  title: 'Clean Freighter Escort',
                  detail: 'Used Kepler telemetry to guide a bulk freighter safely past raiders.',
                  origin: 'Deep Space'
                }
              }
            };
          }
          return {
            reply:
              'A stray raider volley grazes your flank as you screen the freighter, but the captain wires a generous escort fee.',
            effects: {
              hull: -15,
              credits: 40,
              glory: 6,
              flags: { trader_escorted: true },
              log: {
                kind: 'event',
                title: 'Escorted Bulk Freighter',
                detail: 'Took light hull fire screening a merchant freighter near the beacon.',
                origin: 'Deep Space'
              }
            }
          };
        }
      },
      {
        id: 'trade_plating',
        label: 'Trade fuel scrip for spare hull plating',
        reply:
          'You pass over a modest credit chit and the freighter\'s crew welds fresh steel patches onto your hull.',
        effects: {
          credits: -20,
          hull: 25,
          glory: 2
        }
      }
    ]
  },

  derelict_hull: {
    id: 'derelict_hull',
    title: 'Drifting Derelict',
    proseFn: (s) => {
      if (s.flags?.used_gun_fitted) {
        return 'Because of your decision at Tinker\'s Yard, your twin coil cannon hums ready as a scorched corvette drifts across your bow. Its cargo hatch hangs half-jammed in bent plating, and a faint warm glow still pulses from the forward strongroom inside.';
      }
      return 'A scorched corvette drifts dead on the rimward current, its hull pitted by old plasma scars and silent thrusters. Your scanner picks up a jammed cargo hatch and a faintly warm strongroom, though jagged wreckage spins slowly around the breach.';
    },
    choices: [
      {
        id: 'salvage_strongbox',
        label: 'Force the hatch and salvage the strongbox',
        resolve: (s) => {
          if (s.flags?.used_gun_fitted) {
            return {
              reply:
                'Because of your decision at Tinker\'s Yard, a surgical burst from Pike\'s coil cannon shears the jammed lock cleanly, yielding an intact strongbox with zero hull damage.',
              effects: {
                credits: 55,
                glory: 5,
                log: {
                  kind: 'event',
                  title: 'Clean Derelict Salvage',
                  detail: 'Sheared the derelict hatch with your Tinker\'s Yard coil cannon.',
                  origin: 'Deep Space'
                }
              }
            };
          }
          return {
            reply:
              'Spinning debris scrapes your keel as you pry the hatch open, yet the recovered strongbox is heavy with coin.',
            effects: {
              credits: 45,
              hull: -15,
              glory: 3,
              log: {
                kind: 'event',
                title: 'Salvaged Drifting Derelict',
                detail: 'Recovered a strongbox from a scorched corvette despite hull scrapes.',
                origin: 'Deep Space'
              }
            }
          };
        }
      },
      {
        id: 'scan_registry',
        label: 'Scan from range and log its registry',
        reply:
          'You keep a safe standoff distance, record the corvette\'s hull number for Kepler\'s archive, and collect a survey fee.',
        effects: {
          credits: 15,
          glory: 4,
          flags: { derelict_logged: true },
          log: {
            kind: 'event',
            title: 'Logged Derelict Registry',
            detail: 'Recorded a lost corvette\'s hull registry for the Kepler archive.',
            origin: 'Deep Space'
          }
        }
      }
    ]
  }
};

function evaluateRequirement(req, state) {
  if (!req) return { locked: false, lockReason: '' };
  if (typeof req.glory === 'number' && (state.glory || 0) < req.glory) {
    return { locked: true, lockReason: `Needs Glory ${req.glory}` };
  }
  if (typeof req.credits === 'number' && (state.credits || 0) < req.credits) {
    return { locked: true, lockReason: `Needs ${req.credits} Credits` };
  }
  if (req.flag && !state.flags?.[req.flag]) {
    return { locked: true, lockReason: req.flagLabel || 'Requires prior favour' };
  }
  return { locked: false, lockReason: '' };
}

/**
 * Resolve a card definition against the current game state, evaluating
 * conditional prose, stat-gated choices, and delayed-consequence replies/effects.
 */
export function resolveCard(def, state) {
  const safeState = state || {};
  const prose = typeof def.proseFn === 'function' ? def.proseFn(safeState) : def.prose;

  const choices = (def.choices || []).map((choice) => {
    const { locked, lockReason } = evaluateRequirement(choice.requires, safeState);
    const resolved = typeof choice.resolve === 'function' ? choice.resolve(safeState) : null;
    return {
      id: choice.id,
      label: choice.label,
      locked,
      lockReason,
      reply: resolved ? resolved.reply : choice.reply,
      effects: resolved ? resolved.effects : (choice.effects || {})
    };
  });

  return {
    id: def.id,
    title: def.title,
    prose,
    choices
  };
}

/**
 * Return revisit header and prose for a planet whose decision sequence is complete.
 */
export function getRevisitCopy(planetId, state) {
  const entry = REVISIT_COPY[planetId] || {
    title: 'Port Control',
    prose: 'Port control clears your cutter for routine docking and supplies.',
    flagNotes: {}
  };
  const flags = state?.flags || {};
  const extra = Object.entries(entry.flagNotes || {})
    .filter(([flag]) => Boolean(flags[flag]))
    .map(([, note]) => note);

  return {
    title: entry.title,
    prose: extra.length ? `${entry.prose} ${extra[0]}` : entry.prose
  };
}
