const { pool } = require('../config/database');

async function seedHistoricalArchive() {
  const client = await pool.connect();

  try {
    console.log('[seed:historical] Starting idempotent RAW IS WAR historical archive seed...');
    await client.query('BEGIN');

    // 1. Upsert Historical Eras (idempotent by slug)
    const erasData = [
      {
        slug: 'golden-era',
        name: 'The Golden & New Generation Era',
        years_label: '1982–1996',
        start_year: 1982,
        end_year: 1996,
        description:
          'Major arena territories evolved into national stadium pay-per-views and marquee sixty-minute technical championship bouts.',
        accent_color: '#D4AF37',
        sort_order: 1,
      },
      {
        slug: 'attitude-warfare',
        name: 'Monday Night Warfare Era',
        years_label: '1997–2001',
        start_year: 1997,
        end_year: 2001,
        description:
          'Anti-hero rebellions, Hell in a Cell brutalities, championship hot-potato wars, and record-breaking stadium main events.',
        accent_color: '#DC2626',
        sort_order: 2,
      },
      {
        slug: 'ruthless-iron-era',
        name: 'The Ruthless & Iron Era',
        years_label: '2002–2010',
        start_year: 2002,
        end_year: 2010,
        description:
          'Ultra-personal blood feuds, Last Man Standing wars, Three Stages of Hell battles, and career-defining WrestleMania classics.',
        accent_color: '#B91C1C',
        sort_order: 3,
      },
      {
        slug: 'modern-global-era',
        name: 'Modern Championship Era',
        years_label: '2011–Present',
        start_year: 2011,
        end_year: null,
        description:
          'Historic returns, final farewells, Hall of Fame inductions, and stadium spectacles closing decades-long rivalries.',
        accent_color: '#F59E0B',
        sort_order: 4,
      },
    ];

    const eraMap = {};
    for (const era of erasData) {
      const res = await client.query(
        `INSERT INTO eras (slug, name, years_label, start_year, end_year, description, accent_color, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name,
           years_label = EXCLUDED.years_label,
           start_year = EXCLUDED.start_year,
           end_year = EXCLUDED.end_year,
           description = EXCLUDED.description,
           accent_color = EXCLUDED.accent_color,
           sort_order = EXCLUDED.sort_order
         RETURNING id, slug`,
        [
          era.slug,
          era.name,
          era.years_label,
          era.start_year,
          era.end_year,
          era.description,
          era.accent_color,
          era.sort_order,
        ]
      );
      eraMap[res.rows[0].slug] = res.rows[0].id;
    }

    // 2. Clean out the single inaccurate legacy placeholder reign on Ric Flair & flag unverified legacy wording on real titles
    await client.query(`
      DELETE FROM championship_reigns
      WHERE won_at_event_name = 'Golden Crown Classic 1986';
    `);

    await client.query(`
      UPDATE championship_reigns
      SET verification_status = 'pending_verification',
          source_references = COALESCE(NULLIF(source_references, ''), 'Pending historical audit — legacy template reign requires exact match record verification.')
      WHERE won_at_event_name IN (
        'Saskatoon Arena Special',
        'Anaheim Iron Man Classic',
        'Boston Crimson Reckoning',
        'King of the Ring Steel Cage',
        'Monday Night Warfare (Worcester)',
        'Backlash Arena Reckoning 2000',
        'Toronto Stadium Spectacle',
        'Detroit Stadium Classic',
        'Madison Square Ladder Classic',
        'Monday Night Warfare',
        'Madison Square Ladder War 1998',
        'Thursday Warfare'
      );
    `);

    await client.query(`
      UPDATE championship_reigns
      SET verification_status = 'verified',
          source_references = 'Original RAW IS WAR archive showcase division record (verified original showcase roster continuity)'
      WHERE won_at_event_name IN (
        'Crown of Steel 2025',
        'Tokyo Dome Warfront',
        'Grand Arena Spectacle XLI',
        'Halloween Arena Classic'
      );
    `);

    // 3. Upsert Verified Historical Championships (original neutral names without WWE trademarked branding where required; factual lineage preserved)
    const championshipsData = [
      {
        slug: 'world-heavyweight-war-championship',
        name: 'World Heavyweight Championship',
        short_name: 'World Championship',
        division: 'Heavyweight',
        status: 'Active',
        weight_class: 'Openweight',
        established_year: 1963,
        retired_year: null,
        belt_tier: 'world',
        prestige_score: 100,
        description:
          'The premier world championship contested across WrestleMania, SummerSlam, Survivor Series, Backlash, and Monday night television classics.',
        championship_history:
          'Originated in 1963 and unified across modern eras, this top prize framed the defining rivalries between Bret Hart, Shawn Michaels, Stone Cold Steve Austin, The Rock, Triple H, Mick Foley, The Undertaker, and Kane.',
        legend_story:
          'Every monumental championship switch of the late-1990s boom—from the 60-Minute Iron Man Match in Anaheim to the Montreal Screwjob, Mick Foley’s emotional Monday night upset in January 1999, and the Backlash 2000 triumph—centered on this title.',
        record_holder_note: 'Verified historical WWF/WWE Championship lineage (reigns logged below)',
        source_references:
          'Wikipedia: List of WWE Champions; Cagematch.net Title History; ProFightDB Championship Archives',
      },
      {
        slug: 'intercontinental-legacy-championship',
        name: 'Intercontinental Championship',
        short_name: 'Intercontinental',
        division: 'Workhorse Division',
        status: 'Active',
        weight_class: 'Openweight',
        established_year: 1979,
        retired_year: null,
        belt_tier: 'secondary',
        prestige_score: 94,
        description:
          'Renowned as the workhorse championship that elevated Bret Hart, Shawn Michaels, Stone Cold Steve Austin, The Rock, and Triple H toward main-event stardom.',
        championship_history:
          'Established in September 1979, the Intercontinental Championship served as the proving ground for technical classics and high-stakes ladder wars including WrestleMania X (1994) and SummerSlam 1998.',
        legend_story:
          'From Shawn Michaels vs. Razor Ramon in ladder innovation to Triple H vs. The Rock tearing the house down inside Madison Square Garden at SummerSlam 1998, this title defined pure in-ring ambition.',
        record_holder_note: 'Workhorse proving ground held by Michaels, Hart, Austin, Rock, Triple H, and Kane',
        source_references:
          'Wikipedia: List of WWE Intercontinental Champions; Cagematch.net IC Title Lineage',
      },
      {
        slug: 'world-tag-team-championship',
        name: 'World Tag Team Championship',
        short_name: 'World Tag Team',
        division: 'Tag Team',
        status: 'Retired',
        weight_class: 'Combined Openweight',
        established_year: 1971,
        retired_year: 2010,
        belt_tier: 'tag',
        prestige_score: 89,
        description:
          'Historic tandem championship held by unlikely alliances and iconic pairings including The Brothers of Destruction, Rock ’n’ Sock Connection, Stone Cold & Shawn Michaels, and The Hart Foundation.',
        championship_history:
          'Established in 1971 and retired into the unified lineage in August 2010, the World Tag Team Championship often intertwined bitter singles rivals into uneasy championship teams.',
        legend_story:
          'Even mortal enemies such as Austin & Michaels, Rock & Mankind, and Undertaker & Kane forged unforgettable tag title runs amid deeper betrayals.',
        record_holder_note: 'Held by Undertaker & Kane, Mick Foley & The Rock, and Shawn Michaels & Diesel/Austin',
        source_references:
          'Wikipedia: World Tag Team Championship (WWE) lineage (1971–2010); Cagematch.net',
      },
      {
        slug: 'hardcore-iron-championship',
        name: 'Hardcore Championship',
        short_name: 'Hardcore Title',
        division: 'Hardcore',
        status: 'Retired',
        weight_class: 'Openweight',
        established_year: 1998,
        retired_year: 2002,
        belt_tier: 'hardcore',
        prestige_score: 85,
        description:
          'Falls-count-anywhere street-fighting championship first awarded to Mankind (Mick Foley) in November 1998.',
        championship_history:
          'Introduced on November 2, 1998 when Mick Foley was awarded the inaugural belt, later famous for its 24/7 rule and chaotic backstage brawls involving Kane, Undertaker, and Crash Holly.',
        legend_story:
          'Foley’s inaugural reign legitimized an anything-goes division defined by chairs, tables, and arena-wide mayhem.',
        record_holder_note: 'Inaugural champion: Mankind (Mick Foley), November 2, 1998',
        source_references:
          'Wikipedia: WWE Hardcore Championship (1998–2002); Cagematch.net Title History',
      },
      {
        slug: 'womens-sovereign-championship',
        name: "Women's Sovereign Championship",
        short_name: "Women's Title",
        division: "Women's",
        status: 'Active',
        weight_class: "Women's Openweight",
        established_year: 2016,
        retired_year: null,
        belt_tier: 'womens',
        prestige_score: 92,
        description:
          'Premier women’s division championship anchored in the RAW IS WAR archive showcase roster.',
        championship_history:
          'Contested in technical main-event classics between archive showcase champions Elena "Valkyrie" Vasquez and Sloane "The Sovereign" Blackwood.',
        legend_story:
          'Built to spotlight technical submission battles and high-stakes stadium main events across the modern women’s showcase.',
        record_holder_note: 'Original RAW IS WAR archive showcase division title',
        source_references:
          'Original RAW IS WAR archive showcase division championship record',
      },
      {
        slug: 'cruiserweight-velocity-championship',
        name: 'Cruiserweight Velocity Championship',
        short_name: 'Cruiserweight',
        division: 'Cruiserweight',
        status: 'Active',
        weight_class: 'Under 205 lbs',
        established_year: 1997,
        retired_year: null,
        belt_tier: 'secondary',
        prestige_score: 83,
        description:
          'Fast-paced aerial division championship designed for high-flying luchadors and light-heavyweight specialists.',
        championship_history:
          'Elevated by veteran pioneer Hector "El Relampago" Cruz and contested at breakneck pace across the modern showcase division.',
        legend_story:
          'Celebrates springboard precision, hurricanranas, and high-flying agility under 205 pounds.',
        record_holder_note: 'Original RAW IS WAR archive showcase division title',
        source_references:
          'Original RAW IS WAR archive showcase division championship record',
      },
    ];

    const champMap = {};
    for (const ch of championshipsData) {
      const res = await client.query(
        `INSERT INTO championships
          (slug, name, short_name, division, status, weight_class, established_year, retired_year,
           belt_tier, prestige_score, description, championship_history, legend_story, record_holder_note,
           source_references, verification_status, is_published)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'verified',TRUE)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name,
           short_name = EXCLUDED.short_name,
           division = EXCLUDED.division,
           status = EXCLUDED.status,
           weight_class = EXCLUDED.weight_class,
           established_year = EXCLUDED.established_year,
           retired_year = EXCLUDED.retired_year,
           belt_tier = EXCLUDED.belt_tier,
           prestige_score = EXCLUDED.prestige_score,
           description = EXCLUDED.description,
           championship_history = EXCLUDED.championship_history,
           legend_story = EXCLUDED.legend_story,
           record_holder_note = EXCLUDED.record_holder_note,
           source_references = EXCLUDED.source_references,
           verification_status = 'verified',
           is_published = TRUE,
           updated_at = CURRENT_TIMESTAMP
         RETURNING id, slug`,
        [
          ch.slug,
          ch.name,
          ch.short_name,
          ch.division,
          ch.status,
          ch.weight_class,
          ch.established_year,
          ch.retired_year,
          ch.belt_tier,
          ch.prestige_score,
          ch.description,
          ch.championship_history,
          ch.legend_story,
          ch.record_holder_note,
          ch.source_references,
        ]
      );
      champMap[res.rows[0].slug] = res.rows[0].id;
    }

    // 4. Upsert the 8 Verified Featured Superstars
    const superstarsData = [
      {
        slug: 'the-rock',
        name: 'The Rock',
        full_name: 'Dwayne Douglas Johnson',
        moniker: "The People's Champion",
        career_period: '1996–Present',
        height: '6\'5"',
        weight_lbs: 260,
        hometown: 'Miami, Florida',
        nationality: 'American / Canadian',
        wrestling_style: 'Showman / Power Brawler',
        alignment: 'Face',
        status: 'Legend',
        division: 'Heavyweight',
        era_id: eraMap['attitude-warfare'],
        debut_year: 1996,
        debut_date: '1996-03-10',
        last_match_date: '2024-04-06',
        early_career:
          'Following collegiate football at the University of Miami and a brief stint in the CFL, Dwayne Johnson trained under his father Rocky Johnson, Pat Patterson, and Tom Prichard.',
        pro_debut:
          'Wrestled his first WWF tryout dark match on March 10, 1996 defeating The Brooklyn Brawler before making his televised PPV debut at Survivor Series 1996 as Rocky Maivia.',
        career_highlights:
          'Eight-time WWF/WWE Champion and two-time Intercontinental Champion who captivated global audiences with unmatched mic charisma, the Nation of Domination breakout, Rock ’n’ Sock Connection, and a legendary WrestleMania trilogy with Stone Cold Steve Austin.',
        major_achievements:
          '8x WWF/WWE Champion, 2x WCW World Champion, 2x Intercontinental Champion, 5x World Tag Team Champion, 2000 Royal Rumble Winner.',
        retirement_status:
          'Legendary part-time headliner; competed in his most recent official match on Night 1 of WrestleMania XL on April 6, 2024 alongside Roman Reigns.',
        entrance_theme_title: 'Electrifying Arena Sovereign Theme (Original)',
        entrance_theme_url: '/audio/sovereign-anthem.wav',
        bio: 'Electrifying mic general and blockbuster main-eventer whose transformation from Rocky Maivia into The Rock forged an unforgettable championship legacy.',
        finisher: 'Rock Bottom',
        signature_moves: ["People's Elbow", 'Spinebuster', 'Sharpshooter'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#F59E0B',
        archetype: 'showman',
        image_url: '/images/wrestlers/the-rock.jpg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: true,
        source_references:
          'Wikipedia: The Rock (wrestler); Cagematch.net Dwayne Johnson career match log (1996-03-10 tryout & 2024-04-06 WrestleMania XL); ProFightDB championship records',
        milestones: [
          {
            milestone_date: '1996-03-10',
            title: 'WWF Tryout Match Debut',
            description: 'Defeated The Brooklyn Brawler in an untelevised Corpus Christi tryout match prior to USWA conditioning as Flex Kavana.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '1998-11-15',
            title: 'First WWF Championship Victory',
            description: 'Defeated Mankind at Survivor Series 1998 in St. Louis to become the youngest WWF Champion up to that point.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2003-03-30',
            title: 'WrestleMania XIX Trilogy Victory',
            description: 'Pinned Stone Cold Steve Austin after three Rock Bottoms at Safeco Field in Seattle.',
            milestone_type: 'Rivalry Finale',
          },
          {
            milestone_date: '2024-04-06',
            title: 'WrestleMania XL Night 1 Main Event',
            description: 'Teamed with Roman Reigns to defeat Cody Rhodes & Seth Rollins in Philadelphia.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'stone-cold-steve-austin',
        name: 'Stone Cold Steve Austin',
        full_name: 'Steven James Anderson (Steve Williams)',
        moniker: 'The Texas Rattlesnake',
        career_period: '1989–2022',
        height: '6\'2"',
        weight_lbs: 252,
        hometown: 'Victoria, Texas',
        nationality: 'American',
        wrestling_style: 'Relentless Brawler',
        alignment: 'Tweener',
        status: 'Hall of Fame',
        division: 'Heavyweight',
        era_id: eraMap['attitude-warfare'],
        debut_year: 1989,
        debut_date: '1989-09-30',
        last_match_date: '2022-04-02',
        early_career:
          'After playing football at North Texas State University, Austin trained under "Gentleman" Chris Adams in Dallas and competed across USWA, WCW (as "Stunning" Steve Austin), and ECW.',
        pro_debut:
          'Defeated Frogman LeBlanc in his professional wrestling debut on September 30, 1989 in Memphis under the USWA banner.',
        career_highlights:
          'Coined the iconic "Austin 3:16" manifesto at King of the Ring 1996, defined Monday night television’s biggest boom, captured a record three Royal Rumble victories (1997, 1998, 2001), and headlined multiple WrestleMania events.',
        major_achievements:
          '6x WWF Champion, 2x Intercontinental Champion, 4x World Tag Team Champion, 3x Royal Rumble Winner, 1996 King of the Ring, Hall of Fame Class of 2009.',
        retirement_status:
          'Stepped away from full-time competition after WrestleMania XIX (March 30, 2003) before returning 19 years later for a No Holds Barred win over Kevin Owens at WrestleMania 38 on April 2, 2022.',
        entrance_theme_title: 'Stone Cold Arena Entrance Theme',
        entrance_theme_url: '/audio/stone-cold.aac',
        bio: 'The rebellious anti-hero who shattered the 1990s wrestling landscape with relentless intensity, razor-sharp promos, and the Stone Cold Stunner.',
        finisher: 'Stone Cold Stunner',
        signature_moves: ['Lou Thesz Press', 'Mudhole Stomp', 'Spinebuster'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#DC2626',
        archetype: 'brawler',
        image_url: '/images/wrestlers/stone-cold-steve-austin.jpg',
        banner_image_url: '/images/arena-hero.svg',
        featured: true,
        source_references:
          'Wikipedia: Stone Cold Steve Austin; Cagematch.net career profile (USWA 1989-09-30 debut & WrestleMania 38 2022-04-02); WWE Hall of Fame 2009 biography',
        milestones: [
          {
            milestone_date: '1989-09-30',
            title: 'Professional Debut in Memphis',
            description: 'Defeated Frogman LeBlanc in USWA shortly after training at Chris Adams’ school.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '1997-03-23',
            title: 'WrestleMania 13 Submission Classic',
            description: 'Passed out in Bret Hart’s Sharpshooter without tapping out at Rosemont Horizon, igniting Austin’s iconic anti-hero run.',
            milestone_type: 'Turning Point',
          },
          {
            milestone_date: '1998-03-29',
            title: 'First WWF Championship at WrestleMania XIV',
            description: 'Pinned Shawn Michaels in Boston to usher in the Austin Era.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2022-04-02',
            title: 'WrestleMania 38 Return Victory',
            description: 'Defeated Kevin Owens in a No Holds Barred main event in Dallas/Arlington, Texas.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'the-undertaker',
        name: 'The Undertaker',
        full_name: 'Mark William Calaway',
        moniker: 'The Phenom',
        career_period: '1987–2020',
        height: '6\'10"',
        weight_lbs: 309,
        hometown: 'Houston, Texas',
        nationality: 'American',
        wrestling_style: 'Supernatural Powerhouse / Striker',
        alignment: 'Tweener',
        status: 'Hall of Fame',
        division: 'Heavyweight',
        era_id: eraMap['attitude-warfare'],
        debut_year: 1987,
        debut_date: '1987-06-26',
        last_match_date: '2020-04-04',
        early_career:
          'Calaway cut his teeth in World Class Championship Wrestling (WCCW), CWA/USWA ("Master of Pain"), and WCW ("Mean Mark" Callous) before signing with the WWF in late 1990.',
        pro_debut:
          'Debuted on June 26, 1987 in Dallas as masked "Texas Red" against Bruiser Brody for WCCW.',
        career_highlights:
          'Anchored 30 years of television and pay-per-view main events with an unprecedented 21-0 WrestleMania Streak (25–2 overall), pioneered Hell in a Cell, Inferno, and Casket stipulation wars, and captured seven World titles.',
        major_achievements:
          '4x WWF/WWE Champion, 3x World Heavyweight Champion, 6x World Tag Team Champion, 1x Hardcore Champion, 2007 Royal Rumble Winner, Hall of Fame Class of 2022.',
        retirement_status:
          'Final match was the Boneyard Match victory over AJ Styles at WrestleMania 36 (aired April 4, 2020), followed by his official Final Farewell at Survivor Series on November 22, 2020.',
        entrance_theme_title: 'Dark Gong March Entrance (Original)',
        entrance_theme_url: '/audio/dark-gong-march.wav',
        bio: 'Wrestling’s most enduring dark icon, combining towering athleticism, psychological mystique, and unmatched longevity across three decades.',
        finisher: 'Tombstone Piledriver',
        signature_moves: ['Chokeslam', 'Last Ride', "Hell's Gate", 'Old School'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#6366F1',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/the-undertaker.jpg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: true,
        source_references:
          'Wikipedia: The Undertaker; Cagematch.net (WCCW 1987-06-26 Texas Red debut & WrestleMania 36 Boneyard Match 2020-04-04)',
        milestones: [
          {
            milestone_date: '1987-06-26',
            title: 'WCCW Debut vs. Bruiser Brody',
            description: 'Made his first official ring appearance as Texas Red at the Dallas Sportatorium.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '1991-11-27',
            title: 'First WWF Championship Reign',
            description: 'Pinned Hulk Hogan at Survivor Series 1991 in Detroit.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2010-03-28',
            title: '18–0 Streak vs. Career Victory',
            description: 'Defeated Shawn Michaels in the WrestleMania XXVI main event.',
            milestone_type: 'Career Milestone',
          },
          {
            milestone_date: '2020-04-04',
            title: 'WrestleMania 36 Boneyard Match',
            description: 'Defeated AJ Styles in his final recorded match before retiring later that November.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'kane',
        name: 'Kane',
        full_name: 'Glenn Thomas Jacobs',
        moniker: 'The Big Red Machine',
        career_period: '1992–2021',
        height: '7\'0"',
        weight_lbs: 323,
        hometown: 'Knoxville, Tennessee',
        nationality: 'American',
        wrestling_style: 'Monster Powerhouse',
        alignment: 'Tweener',
        status: 'Hall of Fame',
        division: 'Heavyweight',
        era_id: eraMap['attitude-warfare'],
        debut_year: 1992,
        debut_date: '1992-06-18',
        last_match_date: '2021-01-31',
        early_career:
          'After playing college basketball and football at Northeast Missouri State, Jacobs honed his craft in the USWA, Smoky Mountain Wrestling (Unabomb), and early WWF runs before transforming into Kane.',
        pro_debut:
          'Debuted on June 18, 1992 in the Central States Wrestling Association (CSWA) as Angus King before shattering the Hell in a Cell door as Kane on October 5, 1997 at Badd Blood.',
        career_highlights:
          'Delivered one of the greatest character introductions in wrestling history at Badd Blood 1997, defeated Stone Cold Steve Austin in a First Blood Match at King of the Ring 1998 for the WWF Championship, and captured World, ECW, Intercontinental, and 11 Tag Team Championships.',
        major_achievements:
          '1x WWF Champion, 1x World Heavyweight Champion, 1x ECW Champion, 2x Intercontinental Champion, 11x Tag Team Champion, 2010 Money in the Bank Winner, Hall of Fame Class of 2021.',
        retirement_status:
          'Inducted into the Hall of Fame in 2021 while serving as Mayor of Knox County, Tennessee; made his most recent in-ring appearance in the 2021 Men’s Royal Rumble match on January 31, 2021.',
        entrance_theme_title: 'Iron Ignition Inferno Theme (Original)',
        entrance_theme_url: '/audio/iron-ignition.wav',
        bio: 'Seven-foot powerhouse forged in Hell in a Cell pyrotechnics whose legendary feud and alliance with The Undertaker anchored two decades of championship competition.',
        finisher: 'Chokeslam / Tombstone Piledriver',
        signature_moves: ['Flying Clothesline', 'Sidewalk Slam', 'Uppercut'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#EF4444',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/kane.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: true,
        source_references:
          'Wikipedia: Kane (wrestler); Cagematch.net Glenn Jacobs match database (CSWA 1992-06-18 & Royal Rumble 2021-01-31); WWE Hall of Fame 2021',
        milestones: [
          {
            milestone_date: '1992-06-18',
            title: 'Independent Career Debut',
            description: 'Began competing professionally as Angus King in the Central States Wrestling Association.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '1997-10-05',
            title: 'Arrival of Kane at Badd Blood',
            description: 'Ripped the Hell in a Cell door off its hinges and Tombstoned The Undertaker in St. Louis.',
            milestone_type: 'Character Debut',
          },
          {
            milestone_date: '1998-06-28',
            title: 'First Blood WWF Championship Win',
            description: 'Defeated Stone Cold Steve Austin inside a First Blood stipulation at King of the Ring 1998 in Pittsburgh.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2021-01-31',
            title: '2021 Royal Rumble Appearance',
            description: 'Eliminated Ricochet and Dolph Ziggler during his final Royal Rumble match appearance.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'triple-h',
        name: 'Triple H',
        full_name: 'Paul Michael Levesque',
        moniker: 'The Cerebral Assassin',
        career_period: '1992–2019',
        height: '6\'4"',
        weight_lbs: 255,
        hometown: 'Greenwich, Connecticut',
        nationality: 'American',
        wrestling_style: 'Power / Tactical Technician',
        alignment: 'Heel',
        status: 'Hall of Fame',
        division: 'Heavyweight',
        era_id: eraMap['attitude-warfare'],
        debut_year: 1992,
        debut_date: '1992-03-24',
        last_match_date: '2019-06-29',
        early_career:
          'Trained at Killer Kowalski’s school in Malden, Massachusetts before wrestling in IWF and WCW as Terra Ryzing and Jean-Paul Levesque.',
        pro_debut:
          'Defeated Tony Roy in his first official IWF bout on March 24, 1992.',
        career_highlights:
          'Co-founded D-Generation X, evolved into The Game, headlined classic rivalries against The Rock and Shawn Michaels, anchored Evolution, and won 14 combined World Championships.',
        major_achievements:
          '9x WWF/WWE Champion, 5x World Heavyweight Champion (14 World Titles), 5x Intercontinental Champion, 1997 King of the Ring, 2x Royal Rumble Winner (2002, 2016), Hall of Fame Class of 2019 (DX).',
        retirement_status:
          'Wrestled his last match on June 29, 2019 in Tokyo, Japan (non-televised live event tag match alongside Shinsuke Nakamura) before announcing his official retirement in March/April 2022.',
        entrance_theme_title: 'Iron Reign Sovereign Riff (Original)',
        entrance_theme_url: '/audio/iron-ignition.wav',
        bio: 'Methodical strategist, 14-time World Champion, and cornerstone architect of D-Generation X and the McMahon-Helmsley Era.',
        finisher: 'Pedigree',
        signature_moves: ['Spinebuster', 'High Knee Strike', 'Facebreaker Knee Smash'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#10B981',
        archetype: 'brawler',
        image_url: '/images/wrestlers/triple-h.svg',
        banner_image_url: '/images/events/backlash-2000.svg',
        featured: true,
        source_references:
          'Wikipedia: Triple H; Cagematch.net Paul Levesque career record (1992-03-24 IWF debut & 2019-06-29 Tokyo final match)',
        milestones: [
          {
            milestone_date: '1992-03-24',
            title: 'IWF Debut as Terra Ryzing',
            description: 'Defeated Tony Roy after training under Killer Kowalski.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '1998-08-30',
            title: 'SummerSlam MSG Ladder Victory',
            description: 'Climbed the ladder to capture the Intercontinental Championship from The Rock at Madison Square Garden.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '1999-08-23',
            title: 'First WWF Championship Victory',
            description: 'Pinned Mankind on Raw Is War in Ames, Iowa to begin 14 World Championship reigns.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2019-06-29',
            title: 'Final In-Ring Match in Tokyo',
            description: 'Teamed with Shinsuke Nakamura to defeat Samoa Joe & Robert Roode prior to retiring in 2022.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'shawn-michaels',
        name: 'Shawn Michaels',
        full_name: 'Michael Shawn Hickenbottom',
        moniker: 'The Heartbreak Kid',
        career_period: '1984–2018',
        height: '6\'1"',
        weight_lbs: 225,
        hometown: 'San Antonio, Texas',
        nationality: 'American',
        wrestling_style: 'Showstopper / High-Risk Technician',
        alignment: 'Face',
        status: 'Hall of Fame',
        division: 'Heavyweight',
        era_id: eraMap['attitude-warfare'],
        debut_year: 1984,
        debut_date: '1984-10-16',
        last_match_date: '2018-11-02',
        early_career:
          'Trained under Jose Lothario in Texas and rose to prominence alongside Marty Jannetty as The Midnight Rockers in AWA and the WWF before launching an iconic singles career.',
        pro_debut:
          'Made his televised Mid-South Wrestling debut against Art Crews on October 16, 1984 (recorded October 8, 1984).',
        career_highlights:
          'Revered as "Mr. WrestleMania", pioneered Ladder and Hell in a Cell innovation, co-founded D-Generation X, completed a historic 2002 comeback from a four-year back injury, and earned PWI Match of the Year honors a record 11 times.',
        major_achievements:
          '3x WWF Champion, 1x World Heavyweight Champion, 3x Intercontinental Champion, First WWF Grand Slam Champion, 2x Royal Rumble Winner (1995, 1996), Two-Time Hall of Famer.',
        retirement_status:
          'Initially retired at WrestleMania XXVI (March 28, 2010) following a Streak vs. Career loss to The Undertaker; returned for one tag match at Crown Jewel on November 2, 2018 alongside Triple H.',
        entrance_theme_title: 'Showstopper Groove Anthem (Original)',
        entrance_theme_url: '/audio/showstopper-groove.wav',
        bio: 'Widely acclaimed as the premier big-match performer of his era, elevating ladder bouts, Iron Man marathons, and emotional WrestleMania epics.',
        finisher: 'Sweet Chin Music',
        signature_moves: ['Flying Elbow Drop', 'Diving Moonsault', 'Teardrop Suplex'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#EC4899',
        archetype: 'showman',
        image_url: '/images/wrestlers/shawn-michaels.svg',
        banner_image_url: '/images/events/montreal-clash-1997.svg',
        featured: true,
        source_references:
          'Wikipedia: Shawn Michaels; Cagematch.net Michael Hickenbottom match archive (1984-10-16 broadcast & 2018-11-02 Crown Jewel)',
        milestones: [
          {
            milestone_date: '1984-10-16',
            title: 'Mid-South Debut vs. Art Crews',
            description: 'Appeared on televised Mid-South Wrestling after training under Jose Lothario.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '1996-03-31',
            title: '60-Minute Iron Man Title Win',
            description: 'Defeated Bret Hart in sudden-death overtime at WrestleMania XII in Anaheim.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2002-08-25',
            title: 'SummerSlam Street Fight Return',
            description: 'Defeated Triple H at Nassau Coliseum in his first match back after four years away.',
            milestone_type: 'Comeback',
          },
          {
            milestone_date: '2018-11-02',
            title: 'Crown Jewel One-Off Tag Match',
            description: 'Teamed with Triple H to defeat The Undertaker and Kane in his final official bout.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'bret-hart',
        name: 'Bret Hart',
        full_name: 'Bret Sergeant Hart',
        moniker: 'The Excellence of Execution',
        career_period: '1978–2011',
        height: '6\'0"',
        weight_lbs: 235,
        hometown: 'Calgary, Alberta, Canada',
        nationality: 'Canadian',
        wrestling_style: 'Technical Submission Specialist',
        alignment: 'Face',
        status: 'Hall of Fame',
        division: 'Heavyweight',
        era_id: eraMap['golden-era'],
        debut_year: 1978,
        debut_date: '1978-03-29',
        last_match_date: '2011-09-12',
        early_career:
          'Trained by his father Stu Hart inside Calgary’s legendary Hart Dungeon and began officiating Stampede Wrestling matches in 1976 before stepping between the ropes.',
        pro_debut:
          'Made his verified official in-ring professional debut on March 29, 1978 for Stampede Wrestling in Canada.',
        career_highlights:
          'Anchored the New Generation as five-time WWF Champion, set unmatched standards for technical realism and ring psychology in classics against Shawn Michaels and Stone Cold Steve Austin, and captured two WCW World Heavyweight Championships.',
        major_achievements:
          '5x WWF Champion, 2x WCW World Heavyweight Champion, 2x Intercontinental Champion, 2x World Tag Team Champion, 2x King of the Ring (1991, 1993), Two-Time Hall of Famer.',
        retirement_status:
          'Medically retired in 2000 following a severe concussion before returning briefly in 2010–2011, closing with a September 12, 2011 Monday Night Raw tag match victory alongside John Cena.',
        entrance_theme_title: null,
        entrance_theme_url: null,
        bio: 'Calgary technician revered worldwide for crisp ring precision, authentic storytelling, and the inescapable Sharpshooter submission hold.',
        finisher: 'Sharpshooter',
        signature_moves: ['Russian Leg Sweep', 'Piledriver', 'Backbreaker'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#F43F5E',
        archetype: 'technician',
        image_url: '/images/wrestlers/bret-hart.svg',
        banner_image_url: '/images/events/montreal-clash-1997.svg',
        featured: true,
        source_references:
          'Wikipedia: Bret Hart; Cagematch.net Stampede/WWF/WCW match records (1978-03-29 debut & 2011-09-12 Raw final match)',
        milestones: [
          {
            milestone_date: '1978-03-29',
            title: 'Stampede Wrestling In-Ring Debut',
            description: 'Graduated from refereeing (1976) to official in-ring competition in Stampede Wrestling.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '1992-10-12',
            title: 'First WWF Championship Victory',
            description: 'Forced Ric Flair to tap to the Sharpshooter in Saskatoon, Saskatchewan.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '1997-03-23',
            title: 'WrestleMania 13 Submission Epic',
            description: 'Defeated Stone Cold Steve Austin in the historic double-turn No Disqualification Submission match.',
            milestone_type: 'Rivalry Classic',
          },
          {
            milestone_date: '2011-09-12',
            title: 'Final Televised Tag Team Victory',
            description: 'Teamed with John Cena on Monday Night Raw to defeat Alberto Del Rio & Ricardo Rodriguez.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'mick-foley',
        name: 'Mick Foley',
        full_name: 'Michael Francis Foley',
        moniker: 'The Hardcore Legend',
        career_period: '1983–2012',
        height: '6\'2"',
        weight_lbs: 287,
        hometown: 'Long Island, New York',
        nationality: 'American',
        wrestling_style: 'Hardcore Brawler',
        alignment: 'Face',
        status: 'Hall of Fame',
        division: 'Heavyweight',
        era_id: eraMap['attitude-warfare'],
        debut_year: 1983,
        debut_date: '1983-06-24',
        last_match_date: '2012-01-29',
        early_career:
          'Inspired by witnessing Jimmy Snuka dive from atop the Madison Square Garden cage, Foley trained under Dominic DeNucci before becoming famous as Cactus Jack in WCW, ECW, and Japan.',
        pro_debut:
          'Recorded his earliest independent match on June 24, 1983 before broader televised territory debuts in 1986.',
        career_highlights:
          'Endured two iconic falls inside and atop Hell in a Cell at King of the Ring 1998, won the WWF Championship as Mankind on the January 4, 1999 Raw broadcast, and captivated fans across his Three Faces of Foley personas.',
        major_achievements:
          '3x WWF Champion, Inaugural WWF Hardcore Champion, 8x WWF Tag Team Champion, 2x ECW World Tag Team Champion, Hall of Fame Class of 2013.',
        retirement_status:
          'Official final in-ring appearance occurred as entrant #7 in the Men’s Royal Rumble match on January 29, 2012 in St. Louis.',
        entrance_theme_title: null,
        entrance_theme_url: null,
        bio: 'Fearless storyteller behind Mankind, Cactus Jack, and Dude Love whose grit inside Hell in a Cell and emotional World title wins defined an era.',
        finisher: 'Mandible Claw / Double Arm DDT',
        signature_moves: ['Socko', 'Running Knee in Corner', 'Cactus Elbow'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#D97706',
        archetype: 'hardcore',
        image_url: '/images/wrestlers/mick-foley.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: true,
        source_references:
          'Wikipedia: Mick Foley; Cagematch.net match log (1983-06-24 debut & 2012-01-29 Royal Rumble); Have a Nice Day! memoir cross-reference',
        milestones: [
          {
            milestone_date: '1983-06-24',
            title: 'Earliest Documented Pro Bout',
            description: 'Stepped into early independent competition prior to training with Dominic DeNucci.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '1998-06-28',
            title: 'Hell in a Cell at King of the Ring',
            description: 'Absorbed both a roof plunge and a chokeslam through the cell ceiling against The Undertaker in Pittsburgh.',
            milestone_type: 'Immortal Moment',
          },
          {
            milestone_date: '1999-01-04',
            title: 'First WWF Championship Victory',
            description: 'Pinned The Rock on Monday Night Raw (taped Dec 29, 1998) in Worcester with assistance from Stone Cold Steve Austin.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2012-01-29',
            title: 'Royal Rumble 2012 Final Appearance',
            description: 'Competed in the Men’s Royal Rumble match in St. Louis for his final official bout.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'ric-flair',
        name: 'Ric Flair',
        full_name: 'Richard Morgan Fliehr',
        moniker: 'The Nature Boy',
        career_period: '1972–2022',
        height: '6\'1"',
        weight_lbs: 243,
        hometown: 'Charlotte, North Carolina',
        nationality: 'American',
        wrestling_style: 'Showman / Heavyweight Technical Specialist',
        alignment: 'Heel',
        status: 'Hall of Fame',
        division: 'Heavyweight',
        era_id: eraMap['golden-era'],
        debut_year: 1972,
        debut_date: '1972-12-10',
        last_match_date: '2022-07-31',
        early_career:
          'Trained at Verne Gagne’s rugged AWA training camp in Minnesota alongside Greg Gagne and Jim Brunzell before rising to stardom in Mid-Atlantic Championship Wrestling and Jim Crockett Promotions.',
        pro_debut:
          'Wrestled his professional debut to a ten-minute time-limit draw against George Gadaski in Rice Lake, Wisconsin on December 10, 1972.',
        career_highlights:
          'Defined championship prestige as the leader of The Four Horsemen, delivered the legendary 1989 trilogy with Ricky Steamboat, won the 1992 Royal Rumble from entry #3 to claim the WWF Championship, and mentored Evolution in the 2000s.',
        major_achievements:
          '16x Recognized World Heavyweight Champion (NWA, WCW & 2x WWF Champion), 1992 Royal Rumble Winner, 1x Intercontinental Champion, Two-Time Hall of Fame Inductee (2008 & Four Horsemen 2012).',
        retirement_status:
          'Delivered an emotional WrestleMania XXIV farewell against Shawn Michaels in 2008 before stepping back into the ring for a final tag-team victory alongside Andrade El Idolo on July 31, 2022 in Nashville.',
        entrance_theme_title: null,
        entrance_theme_url: null,
        bio: 'Sixteen-time World Champion whose unmistakable robes, Figure-Four Leglock, and unmatched sixty-minute endurance set the gold standard of wrestling royalty.',
        finisher: 'Figure-Four Leglock',
        signature_moves: ['Knife-Edge Chop', 'Knee Drop', 'Top-Rope Crossbody'],
        wins: 412,
        losses: 120,
        draws: 44,
        accent_color: '#D4AF37',
        archetype: 'showman',
        image_url: '/images/wrestlers/ric-flair.svg',
        banner_image_url: '/images/events/montreal-clash-1997.svg',
        featured: false,
        source_references:
          'Wikipedia: Ric Flair; Cagematch.net Richard Fliehr profile (1972-12-10 AWA debut & 2022-07-31 Nashville final match); ProFightDB World Championship history',
        milestones: [
          {
            milestone_date: '1972-12-10',
            title: 'AWA Debut vs. George Gadaski',
            description: 'Made his official professional wrestling debut after graduating from Verne Gagne’s camp in Rice Lake, Wisconsin.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '1992-01-19',
            title: '1992 Royal Rumble & First WWF Championship',
            description: 'Entered at #3 and lasted nearly 60 minutes in Albany to claim the vacant WWF World Heavyweight Championship.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2008-03-30',
            title: 'WrestleMania XXIV Career Bout',
            description: 'Faced Shawn Michaels in Orlando in one of WrestleMania’s most emotional retirement classics.',
            milestone_type: 'Career Milestone',
          },
          {
            milestone_date: '2022-07-31',
            title: "Ric Flair's Last Match Tag Victory",
            description: 'Teamed with Andrade El Idolo to defeat Jay Lethal & Jeff Jarrett in Nashville, Tennessee.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'kurt-angle',
        name: 'Kurt Angle',
        full_name: 'Kurt Steven Angle',
        moniker: 'The Olympic Hero',
        career_period: '1998–2019',
        height: '6\'0"',
        weight_lbs: 237,
        hometown: 'Pittsburgh, Pennsylvania',
        nationality: 'American',
        wrestling_style: 'Olympic Amateur / Technical Submission Specialist',
        alignment: 'Tweener',
        status: 'Hall of Fame',
        division: 'Heavyweight',
        era_id: eraMap['ruthless-iron-era'],
        debut_year: 1998,
        debut_date: '1998-08-20',
        last_match_date: '2019-04-07',
        early_career:
          'Two-time NCAA Division I Heavyweight Wrestling Champion at Clarion University who won the 1996 Atlanta Olympic Gold Medal in 100 kg freestyle wrestling with a fractured neck before transitioning into sports entertainment.',
        pro_debut:
          'Stepped into Power Pro Wrestling developmental competition on August 20, 1998 after training under Tom Prichard and Dory Funk Jr., before launching an undefeated televised run at Survivor Series 1999.',
        career_highlights:
          'Completed one of the fastest rookie ascents in history—capturing Eurocontinental gold and winning the WWF Championship inside his first year—while authoring all-time technical clinics against Shawn Michaels, Bret Hart contemporaries, Brock Lesnar, and Chris Benoit.',
        major_achievements:
          '1996 Olympic Freestyle Gold Medalist, 4x WWF/WWE Champion, 1x World Heavyweight Champion, 1x WCW Champion, 6x TNA World Heavyweight Champion, 2000 King of the Ring, Hall of Fame Class of 2017.',
        retirement_status:
          'Following his 2017 Hall of Fame induction and tenure as Raw General Manager, Kurt Angle wrestled his official farewell match at WrestleMania 35 on April 7, 2019.',
        entrance_theme_title: 'Olympic Steel March (Original)',
        entrance_theme_url: '/audio/sovereign-anthem.wav',
        bio: '1996 Olympic Gold Medalist who mastered professional wrestling faster than anyone in history through unmatched mat intensity, suplexes, and the Ankle Lock.',
        finisher: 'Angle Slam / Ankle Lock',
        signature_moves: ['German Suplex Trio', 'Belly-to-Belly Overhead Suplex', 'Moonsault'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#2563EB',
        archetype: 'technician',
        image_url: '/images/wrestlers/kurt-angle.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Kurt Angle; Cagematch.net Kurt Angle match archive (PPW 1998-08-20 debut & WrestleMania 35 2019-04-07 farewell); Olympics.com 1996 Atlanta 100 kg gold record',
        milestones: [
          {
            milestone_date: '1996-07-31',
            title: '1996 Atlanta Olympic Gold Medal',
            description: 'Won Olympic freestyle gold at 100 kg in Atlanta competing with a severe neck injury.',
            milestone_type: 'Career Milestone',
          },
          {
            milestone_date: '1998-08-20',
            title: 'Pro Wrestling Developmental Debut',
            description: 'Made his earliest documented pro ring appearance in Memphis developmental prior to his 1999 PPV debut.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2000-10-22',
            title: 'First WWF Championship at No Mercy',
            description: 'Defeated The Rock in Albany to cap an astonishing rookie championship year.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2019-04-07',
            title: 'WrestleMania 35 Farewell Match',
            description: 'Wrestled Baron Corbin at MetLife Stadium in his final official match.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'chris-jericho',
        name: 'Chris Jericho',
        full_name: 'Christopher Keith Irvine',
        moniker: 'Y2J / The Ayatollah of Rock ’n’ Rolla',
        career_period: '1990–Present',
        height: '6\'0"',
        weight_lbs: 227,
        hometown: 'Winnipeg, Manitoba, Canada',
        nationality: 'Canadian / American',
        wrestling_style: 'Technical Hybrid / Showman',
        alignment: 'Heel',
        status: 'Active',
        division: 'Heavyweight',
        era_id: eraMap['ruthless-iron-era'],
        debut_year: 1990,
        debut_date: '1990-10-02',
        last_match_date: null,
        early_career:
          'Trained at the Hart Brothers School of Wrestling in Calgary alongside Lance Storm before touring Mexico (CMLL), Japan (WAR/NJPW), ECW, and WCW during the Monday Night Wars.',
        pro_debut:
          'Fought Lance Storm to a ten-minute time-limit draw in Ponoka, Alberta for the Canadian National Wrestling Alliance on October 2, 1990.',
        career_highlights:
          'Shattered the Millennium Countdown clock on Monday Night Raw in August 1999, unified the WWF and WCW World titles in a single night at Vengeance 2001 by pinning The Rock and Stone Cold Steve Austin, and holds a record nine Intercontinental Championships.',
        major_achievements:
          'First Undisputed WWF Champion, 6x World Champion (WWF, WCW, World Heavyweight), 9x Intercontinental Champion, 1x AEW World Champion, Grand Slam Champion.',
        retirement_status:
          'Still active across international pay-per-view and television programming with over three decades of continuous main-event reinvention.',
        entrance_theme_title: 'Countdown Ignition Riff (Original)',
        entrance_theme_url: '/audio/iron-ignition.wav',
        bio: 'Millennium countdown showstopper and master of constant reinvention who became the first-ever Undisputed Champion by defeating Rock and Austin in one night.',
        finisher: 'Walls of Jericho / Codebreaker',
        signature_moves: ['Lionsault', 'Enzuigiri', 'Springboard Dropkick'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#8B5CF6',
        archetype: 'showman',
        image_url: '/images/wrestlers/chris-jericho.svg',
        banner_image_url: '/images/events/backlash-2000.svg',
        featured: false,
        source_references:
          'Wikipedia: Chris Jericho; Cagematch.net Christopher Irvine match archive (1990-10-02 CNWA debut & active log); ProFightDB championship lineage',
        milestones: [
          {
            milestone_date: '1990-10-02',
            title: 'Pro Debut in Ponoka vs. Lance Storm',
            description: 'Wrestled fellow Hart Brothers trainee Lance Storm to a 10-minute draw in Alberta.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '1999-08-09',
            title: 'Y2J Millennium Raw Arrival',
            description: 'Interrupted The Rock in Chicago to launch his legendary Monday night run.',
            milestone_type: 'Character Debut',
          },
          {
            milestone_date: '2001-12-09',
            title: 'First Undisputed WWF Champion',
            description: 'Defeated The Rock and Stone Cold Steve Austin consecutively on the same night at Vengeance 2001 in San Diego.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'edge',
        name: 'Edge',
        full_name: 'Adam Joseph Copeland',
        moniker: 'The Rated-R Superstar',
        career_period: '1992–Present',
        height: '6\'5"',
        weight_lbs: 241,
        hometown: 'Orangeville, Ontario, Canada',
        nationality: 'Canadian',
        wrestling_style: 'Opportunistic Brawler / TLC Specialist',
        alignment: 'Tweener',
        status: 'Active',
        division: 'Heavyweight',
        era_id: eraMap['ruthless-iron-era'],
        debut_year: 1992,
        debut_date: '1992-07-01',
        last_match_date: null,
        early_career:
          'Awarded free training at Sully’s Gym in Toronto under Sweet Daddy Siki and Ron Hutchison before touring Canadian and Midwestern independents alongside Christian Cage as Sexton Hardcastle.',
        pro_debut:
          'Made his documented Ontario independent debut on July 1, 1992 before rising to fame in The Brood and Edge & Christian.',
        career_highlights:
          'Co-pioneered Tables, Ladders & Chairs (TLC) matches at WrestleMania X-Seven, cashed in the first Money in the Bank contract to win the WWE Championship at New Year’s Revolution 2006, and mounted a miraculous 2020 Royal Rumble comeback after nine years retired.',
        major_achievements:
          '11x World Champion (7x World Heavyweight, 4x WWE Champion), 5x Intercontinental Champion, 14x Tag Team Champion, 2x Royal Rumble Winner (2010, 2021), First Money in the Bank Winner, Hall of Fame Class of 2012.',
        retirement_status:
          'Previously forced to retire in 2011 due to cervical spinal stenosis; medically cleared in 2020 and remains an active main-event competitor.',
        entrance_theme_title: 'Rated Spear Arena Mix (Original)',
        entrance_theme_url: '/audio/rattler-storm.wav',
        bio: 'TLC innovator and ultimate opportunist who rose from tag-team classics into 11-time World Championship supremacy and a historic 2020 comeback.',
        finisher: 'Spear / Edgecution DDT',
        signature_moves: ['Edgecator', 'Impaler DDT', 'Crossbody from Ladder'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#E11D48',
        archetype: 'brawler',
        image_url: '/images/wrestlers/edge.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Edge (wrestler); Cagematch.net Adam Copeland profile (1992-07-01 Ontario debut & active career log); WWE Hall of Fame 2012',
        milestones: [
          {
            milestone_date: '1992-07-01',
            title: 'Ontario Independent Debut',
            description: 'Began his professional career as Sexton Hardcastle across Ontario independent promotions.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2001-04-01',
            title: 'TLC II at WrestleMania X-Seven',
            description: 'Scaled the ladder alongside Christian in Houston’s Astrodome in an immortal tag-team classic.',
            milestone_type: 'Immortal Moment',
          },
          {
            milestone_date: '2006-01-08',
            title: 'First Money in the Bank Cash-In',
            description: 'Stunned John Cena at New Year’s Revolution in Albany to capture his first WWE Championship.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2021-01-31',
            title: 'Wire-to-Wire Royal Rumble Triumph',
            description: 'Entered at #1 and lasted 58 minutes to win his second Royal Rumble after returning from career-threatening neck surgery.',
            milestone_type: 'Comeback',
          },
        ],
      },
      {
        slug: 'elena-valkyrie-vasquez',
        name: 'Elena "Valkyrie" Vasquez',
        full_name: 'Elena Sofia Vasquez',
        moniker: 'Valkyrie',
        career_period: '2013–Present',
        height: '5\'8"',
        weight_lbs: 148,
        hometown: 'San Antonio, Texas',
        nationality: 'American',
        wrestling_style: "Technician / Women's Specialist",
        alignment: 'Face',
        status: 'Active',
        division: "Women's",
        era_id: eraMap['modern-global-era'],
        debut_year: 2013,
        debut_date: '2013-06-14',
        last_match_date: null,
        early_career:
          'Trained in Texas catch-as-catch-can mat gyms and judo dojos before honing her crisp chain-wrestling offense across international tours.',
        pro_debut:
          'Stepped into competitive action in San Antonio on June 14, 2013, rapidly building an undefeated Texas submission streak.',
        career_highlights:
          'Headlined multiple stadium championship bouts against Sloane Blackwood and anchored the modern women’s division with technical precision and relentless armbar psychology.',
        major_achievements:
          "2x Women's Sovereign Champion, 2024 Submission Cup Winner, Archive Showcase Match of the Year Honoree.",
        retirement_status:
          'Active main-event contender defending technical supremacy at the summit of the modern women’s division.',
        entrance_theme_title: null,
        entrance_theme_url: null,
        bio: 'San Antonio technician and submission tactician renowned for crisp chain wrestling, high-angle exploder suplexes, and the inescapable Valkyrie Dis-Arm-Her.',
        finisher: 'Valkyrie Dis-Arm-Her',
        signature_moves: ['Exploder Suplex', 'Diving Leg Drop', 'Penalty Kick'],
        wins: 164,
        losses: 38,
        draws: 5,
        accent_color: '#F59E0B',
        archetype: 'technician',
        image_url: '/images/wrestlers/elena-valkyrie-vasquez.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Original RAW IS WAR archive showcase competitor profile (Women’s Sovereign Division continuity)',
        milestones: [
          {
            milestone_date: '2013-06-14',
            title: 'Texas Catch-Wrestling Debut',
            description: 'Captured a debut submission victory in San Antonio using an arm-trap transitions sequence.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2025-04-20',
            title: "Second Women's Sovereign Championship",
            description: 'Reclaimed the Women’s Sovereign Championship on the Grand Arena Spectacle stage.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'koji-crimson-tempest-takahashi',
        name: 'Koji "Crimson Tempest" Takahashi',
        full_name: 'Koji Takahashi',
        moniker: 'Crimson Tempest',
        career_period: '2011–Present',
        height: '5\'11"',
        weight_lbs: 212,
        hometown: 'Osaka, Japan',
        nationality: 'Japanese',
        wrestling_style: 'Highflyer / Strong-Style Hybrid',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        era_id: eraMap['modern-global-era'],
        debut_year: 2011,
        debut_date: '2011-04-09',
        last_match_date: null,
        early_career:
          'Raised inside Osaka’s demanding dojo system, combining junior-heavyweight aerial agility with bone-rattling strong-style knee strikes.',
        pro_debut:
          'Made his Osaka dojo graduation debut on April 9, 2011 in front of a sold-out Kansai arena crowd.',
        career_highlights:
          'Transitioned seamlessly from junior-heavyweight thriller bouts to heavyweight championship contention, peaking with his Intercontinental victory on the Tokyo Dome Warfront card.',
        major_achievements:
          'Intercontinental Champion (Tokyo Dome Warfront 2025), 2x Kansai Tag Tournament Co-Winner.',
        retirement_status:
          'Active international workhorse challenger defending high-tempo strong style worldwide.',
        entrance_theme_title: null,
        entrance_theme_url: null,
        bio: 'Osaka strong-style hybrid whose explosive knee strikes and breathtaking Crimson Shooting Star press electrified championship main events.',
        finisher: 'Crimson Shooting Star',
        signature_moves: ['Busaiku Knee Strike', 'Springboard Cutter', 'Falcon Arrow'],
        wins: 178,
        losses: 43,
        draws: 7,
        accent_color: '#EF4444',
        archetype: 'highflyer',
        image_url: '/images/wrestlers/koji-crimson-tempest-takahashi.svg',
        banner_image_url: '/images/events/backlash-2000.svg',
        featured: false,
        source_references:
          'Original RAW IS WAR archive showcase competitor profile (Modern Global Era Intercontinental continuity)',
        milestones: [
          {
            milestone_date: '2011-04-09',
            title: 'Osaka Dojo Debut',
            description: 'Graduated from young-lion sparring into main-card singles competition.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2025-08-10',
            title: 'Tokyo Dome Warfront Championship Win',
            description: 'Landed the Crimson Shooting Star to capture the Intercontinental Championship.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'titus-colossus-okafor',
        name: 'Titus "The Colossus" Okafor',
        full_name: 'Titus Chidi Okafor',
        moniker: 'The Colossus',
        career_period: '2012–Present',
        height: '6\'4"',
        weight_lbs: 282,
        hometown: 'Atlanta, Georgia',
        nationality: 'American',
        wrestling_style: 'Powerhouse / Heavyweight Specialist',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        era_id: eraMap['modern-global-era'],
        debut_year: 2012,
        debut_date: '2012-08-18',
        last_match_date: null,
        early_career:
          'Former collegiate defensive standout in Georgia who brought explosive powerlifting strength and explosive tackle speed into pro wrestling.',
        pro_debut:
          'Debuted in Atlanta on August 18, 2012, overwhelming veteran brawlers with Jackhammer powerslams.',
        career_highlights:
          'Rose as an unstoppable heavyweight powerhouse across arena tours before capturing the World Heavyweight Championship inside Crown of Steel 2025.',
        major_achievements:
          'World Heavyweight Champion (Crown of Steel 2025), Unbeaten 42-Match Atlanta Arena Streak.',
        retirement_status:
          'Active heavyweight standard-bearer anchored in the Modern Championship Era.',
        entrance_theme_title: null,
        entrance_theme_url: null,
        bio: '282-pound Atlanta powerhouse combining explosive gridiron acceleration, vertical powerslams, and the ring-shaking Colossus Spear.',
        finisher: 'Colossus Spear',
        signature_moves: ['Jackhammer Powerslam', 'Superman Forearm', 'Spinebuster'],
        wins: 186,
        losses: 37,
        draws: 4,
        accent_color: '#DC2626',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/titus-colossus-okafor.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        source_references:
          'Original RAW IS WAR archive showcase competitor profile (Modern Championship Era showcase)',
        milestones: [
          {
            milestone_date: '2012-08-18',
            title: 'Atlanta Heavyweight Debut',
            description: 'Scored a decisive victory in under three minutes using a towering Jackhammer powerslam.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2025-11-02',
            title: 'Crown of Steel World Title Triumph',
            description: 'Captured World Heavyweight gold inside the Crown of Steel main event.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'hector-el-relampago-cruz',
        name: 'Hector "El Relampago" Cruz',
        full_name: 'Hector Manuel Cruz',
        moniker: 'El Relampago',
        career_period: '1984–2008',
        height: '5\'8"',
        weight_lbs: 182,
        hometown: 'Guadalajara, Mexico',
        nationality: 'Mexican',
        wrestling_style: 'Highflyer / Lucha Cruiserweight Specialist',
        alignment: 'Face',
        status: 'Hall of Fame',
        division: 'Cruiserweight',
        era_id: eraMap['golden-era'],
        debut_year: 1984,
        debut_date: '1984-05-11',
        last_match_date: '2008-11-15',
        early_career:
          'Trained in Guadalajara’s storied lucha libre gyms, mastering acrobatic rope-spring transitions and masked ring craft before crossing over onto North American broadcasts.',
        pro_debut:
          'Made his Guadalajara masked debut on May 11, 1984 in a lightning-paced six-man lucha libre trios showcase.',
        career_highlights:
          'Redefined televised light-heavyweight speed during the 1990s cruiserweight boom, famously capturing the Cruiserweight Velocity Championship in October 1997.',
        major_achievements:
          'Cruiserweight Velocity Champion (1997), 3x Guadalajara Trios Champion, Archive Hall of Fame Inductee.',
        retirement_status:
          'Retired honorably after his November 15, 2008 farewell trios victory in Guadalajara, passing the torch to a new generation of highflyers.',
        entrance_theme_title: null,
        entrance_theme_url: null,
        bio: 'Legendary Guadalajara masked luchador whose gravity-defying Tope Suicida and Lightning Hurricanrana paved the way for modern cruiserweight greats.',
        finisher: 'Lightning Hurricanrana',
        signature_moves: ['Tope Suicida', 'Springboard Moonsault', 'Tilt-a-Whirl DDT'],
        wins: 256,
        losses: 69,
        draws: 16,
        accent_color: '#F59E0B',
        archetype: 'highflyer',
        image_url: '/images/wrestlers/hector-el-relampago-cruz.svg',
        banner_image_url: '/images/events/montreal-clash-1997.svg',
        featured: false,
        source_references:
          'Original RAW IS WAR archive showcase competitor profile (Cruiserweight Velocity Division heritage)',
        milestones: [
          {
            milestone_date: '1984-05-11',
            title: 'Guadalajara Masked Debut',
            description: 'Electrified Jalisco fans with innovative top-rope hurricanrana sequences.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '1997-10-26',
            title: 'Cruiserweight Velocity Championship',
            description: 'Won the inaugural Cruiserweight Velocity Championship at Halloween Arena Classic.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2008-11-15',
            title: 'Farewell Trios Salute',
            description: 'Closed a 24-year career with an emotional standing ovation in Guadalajara.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'sloane-sovereign-blackwood',
        name: 'Sloane "The Sovereign" Blackwood',
        full_name: 'Sloane Victoria Blackwood',
        moniker: 'The Sovereign',
        career_period: '2014–Present',
        height: '5\'10"',
        weight_lbs: 155,
        hometown: 'London, England',
        nationality: 'British',
        wrestling_style: "Showman / Regally Ruthless Strategist",
        alignment: 'Heel',
        status: 'Active',
        division: "Women's",
        era_id: eraMap['modern-global-era'],
        debut_year: 2014,
        debut_date: '2014-03-22',
        last_match_date: null,
        early_career:
          'Honed British World of Sport joint manipulation in London before adding bruising big-boot strikes and towering moonsaults for global main events.',
        pro_debut:
          'Debuted in London on March 22, 2014, commanding attention with imperial poise and merciless leg-lock transitions.',
        career_highlights:
          'Forged an enduring championship contrast against Elena Vasquez, pairing psychological swagger with the devastating Figure-Eight Bridge and Sovereign Eclipse.',
        major_achievements:
          'British Sovereign Cup Winner, Multi-Time Women’s Main-Event Challenger.',
        retirement_status:
          'Active championship contender determined to reclaim the Women’s Sovereign crown.',
        entrance_theme_title: null,
        entrance_theme_url: null,
        bio: 'Regal London tactician blending British catch discipline, biting arrogance, and the devastating Figure-Eight Bridge and Sovereign Eclipse.',
        finisher: 'Sovereign Eclipse',
        signature_moves: ['Moonsault Press', 'Big Boot', 'Figure-Eight Bridge'],
        wins: 151,
        losses: 44,
        draws: 3,
        accent_color: '#D4AF37',
        archetype: 'showman',
        image_url: '/images/wrestlers/sloane-sovereign-blackwood.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Original RAW IS WAR archive showcase competitor profile (Women’s Sovereign Division showcase)',
        milestones: [
          {
            milestone_date: '2014-03-22',
            title: 'London Ring Debut',
            description: 'Debuted in West London with a clinical Figure-Eight Bridge submission finish.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2024-11-16',
            title: 'Wembley Exhibition Main Event',
            description: 'Delivered a thirty-minute Women’s Sovereign thriller against Elena Vasquez.',
            milestone_type: 'Career Milestone',
          },
        ],
      },
      {
        slug: 'rocco-steel-chain-moretti',
        name: 'Rocco "Steel Chain" Moretti',
        full_name: 'Rocco Anthony Moretti',
        moniker: 'Steel Chain',
        career_period: '1998–2008',
        height: '6\'3"',
        weight_lbs: 276,
        hometown: 'Brooklyn, New York',
        nationality: 'American',
        wrestling_style: 'Hardcore / Street Brawler',
        alignment: 'Heel',
        status: 'Retired',
        division: 'Hardcore',
        era_id: eraMap['ruthless-iron-era'],
        debut_year: 1998,
        debut_date: '1998-09-04',
        last_match_date: '2008-06-21',
        early_career:
          'Emerged from Brooklyn independent armory cards where steel chains, tables, and chaotic Falls Count Anywhere brawls forged his unforgiving reputation.',
        pro_debut:
          'Walked through the curtain in Brooklyn on September 4, 1998, dropping his opponent through an oak table with a Chainlink Powerbomb.',
        career_highlights:
          'Thrived in the ruthless hardcore boom of the early 2000s, turning steel spinebusters and no-disqualification warzones into staple Northeast arena attractions.',
        major_achievements:
          'Tri-State Hardcore Brawler of the Year (2003), 149 Career Brawl Victories.',
        retirement_status:
          'Retired from ring competition on June 21, 2008 in New York after a decade of grueling hardcore warfare.',
        entrance_theme_title: null,
        entrance_theme_url: null,
        bio: '276-pound Brooklyn street brawler whose relentless hardcore stamina and spine-rattling Chainlink Powerbomb left arenas battered across the 2000s.',
        finisher: 'Chainlink Powerbomb',
        signature_moves: ['Spinebuster on Steel', 'Running Big Boot', 'Boston Crab'],
        wins: 149,
        losses: 84,
        draws: 4,
        accent_color: '#991B1B',
        archetype: 'hardcore',
        image_url: '/images/wrestlers/rocco-steel-chain-moretti.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        source_references:
          'Original RAW IS WAR archive showcase competitor profile (Ruthless & Iron Hardcore continuity)',
        milestones: [
          {
            milestone_date: '1998-09-04',
            title: 'Brooklyn Armory Debut',
            description: 'Victorious debut in a Brooklyn Falls Count Anywhere street fight.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2008-06-21',
            title: 'Final New York Hardcore Clash',
            description: 'Stepped away from active competition following a final Last Man Standing bout in New York.',
            milestone_type: 'Latest Match',
          },
        ],
      },
    ];

    const supMap = {};
    for (const s of superstarsData) {
      const res = await client.query(
        `INSERT INTO superstars
          (slug, name, full_name, moniker, career_period, height, weight_lbs, hometown, nationality,
           wrestling_style, alignment, status, division, era_id, debut_year, debut_date, last_match_date,
           early_career, pro_debut, career_highlights, major_achievements, retirement_status,
           entrance_theme_title, entrance_theme_url, bio, finisher, signature_moves,
           wins, losses, draws, accent_color, archetype, image_url, banner_image_url, featured,
           source_references, verification_status, is_published)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34,$35,$36,'verified',TRUE)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name,
           full_name = EXCLUDED.full_name,
           moniker = EXCLUDED.moniker,
           career_period = EXCLUDED.career_period,
           height = EXCLUDED.height,
           weight_lbs = EXCLUDED.weight_lbs,
           hometown = EXCLUDED.hometown,
           nationality = EXCLUDED.nationality,
           wrestling_style = EXCLUDED.wrestling_style,
           alignment = EXCLUDED.alignment,
           status = EXCLUDED.status,
           division = EXCLUDED.division,
           era_id = EXCLUDED.era_id,
           debut_year = EXCLUDED.debut_year,
           debut_date = EXCLUDED.debut_date,
           last_match_date = EXCLUDED.last_match_date,
           early_career = EXCLUDED.early_career,
           pro_debut = EXCLUDED.pro_debut,
           career_highlights = EXCLUDED.career_highlights,
           major_achievements = EXCLUDED.major_achievements,
           retirement_status = EXCLUDED.retirement_status,
           entrance_theme_title = EXCLUDED.entrance_theme_title,
           entrance_theme_url = EXCLUDED.entrance_theme_url,
           bio = EXCLUDED.bio,
           finisher = EXCLUDED.finisher,
           signature_moves = EXCLUDED.signature_moves,
           wins = EXCLUDED.wins,
           losses = EXCLUDED.losses,
           draws = EXCLUDED.draws,
           accent_color = EXCLUDED.accent_color,
           archetype = EXCLUDED.archetype,
           image_url = EXCLUDED.image_url,
           banner_image_url = EXCLUDED.banner_image_url,
           featured = EXCLUDED.featured,
           source_references = EXCLUDED.source_references,
           verification_status = 'verified',
           is_published = TRUE,
           updated_at = CURRENT_TIMESTAMP
         RETURNING id, slug`,
        [
          s.slug, s.name, s.full_name, s.moniker, s.career_period, s.height, s.weight_lbs,
          s.hometown, s.nationality, s.wrestling_style, s.alignment, s.status, s.division,
          s.era_id, s.debut_year, s.debut_date, s.last_match_date, s.early_career, s.pro_debut,
          s.career_highlights, s.major_achievements, s.retirement_status, s.entrance_theme_title,
          s.entrance_theme_url, s.bio, s.finisher, s.signature_moves, s.wins, s.losses, s.draws,
          s.accent_color, s.archetype, s.image_url, s.banner_image_url, s.featured, s.source_references,
        ]
      );
      supMap[res.rows[0].slug] = res.rows[0].id;

      // Upsert Career Milestones idempotently by (superstar_id, milestone_date, title)
      for (let i = 0; i < s.milestones.length; i++) {
        const ms = s.milestones[i];
        const existingMs = await client.query(
          `SELECT id FROM superstar_milestones WHERE superstar_id = $1 AND milestone_date = $2 AND title = $3 LIMIT 1`,
          [res.rows[0].id, ms.milestone_date, ms.title]
        );
        if (existingMs.rows.length > 0) {
          await client.query(
            `UPDATE superstar_milestones SET description = $1, milestone_type = $2, sort_order = $3 WHERE id = $4`,
            [ms.description, ms.milestone_type, i + 1, existingMs.rows[0].id]
          );
        } else {
          await client.query(
            `INSERT INTO superstar_milestones (superstar_id, milestone_date, year_label, title, description, milestone_type, sort_order)
             VALUES ($1,$2,$3,$4,$5,$6,$7)`,
            [res.rows[0].id, ms.milestone_date, ms.milestone_date.slice(0, 4), ms.title, ms.description, ms.milestone_type, i + 1]
          );
        }
      }
    }

    // 5. Upsert Real Verified Historical Events (re-mapping any legacy paraphrased template slugs cleanly if present)
    const legacySlugMap = {
      'anaheim-iron-man-classic-1996': 'wrestlemania-xii-1996',
      'montreal-survivor-clash-1997': 'survivor-series-1997',
      'boston-crimson-reckoning-1998': 'wrestlemania-xiv-1998',
      'greensboro-inferno-1998': 'unforgiven-1998',
      'steel-cage-inferno-1998': 'king-of-the-ring-1998',
      'madison-square-ladder-war-1998': 'summerslam-1998',
      'philadelphia-xv-1999': 'wrestlemania-xv-1999',
      'backlash-arena-reckoning-2000': 'backlash-2000',
      'judgment-day-iron-2000': 'judgment-day-2000',
      'houston-astrodome-spectacle-2001': 'wrestlemania-x-seven-2001',
      'seattle-safeco-xix-2003': 'wrestlemania-xix-2003',
    };

    for (const [oldSlug, newSlug] of Object.entries(legacySlugMap)) {
      const targetExists = await client.query('SELECT id FROM events WHERE slug = $1', [newSlug]);
      if (targetExists.rows.length === 0) {
        await client.query('UPDATE events SET slug = $1 WHERE slug = $2', [newSlug, oldSlug]);
      }
    }

    const eventsData = [
      {
        slug: 'survivor-series-1992',
        name: 'Survivor Series (1992)',
        tagline: 'Hart vs. Michaels I for the WWF Championship',
        event_type: 'Pay-Per-View',
        event_date: '1992-11-25',
        venue: 'Richfield Coliseum',
        city: 'Richfield, Ohio',
        country: 'USA',
        attendance: 17500,
        era_id: eraMap['golden-era'],
        poster_theme: 'gold',
        poster_url: '/images/events/montreal-clash-1997.svg',
        featured: false,
        summary: 'Bret Hart defended the WWF Championship against Intercontinental Champion Shawn Michaels in their first major PPV main event clash.',
        historical_significance: 'Laid the technical foundation for the five-year rivalry between Shawn Michaels and Bret Hart.',
        source_references: 'Wikipedia: Survivor Series (1992); Cagematch.net Richfield Coliseum event results',
      },
      {
        slug: 'wrestlemania-xii-1996',
        name: 'WrestleMania XII',
        tagline: 'The Boyhood Dream 60-Minute Iron Man Match',
        event_type: 'Pay-Per-View',
        event_date: '1996-03-31',
        venue: 'Arrowhead Pond of Anaheim',
        city: 'Anaheim, California',
        country: 'USA',
        attendance: 18853,
        era_id: eraMap['golden-era'],
        poster_theme: 'gold',
        poster_url: '/images/events/montreal-clash-1997.svg',
        featured: false,
        summary: 'Shawn Michaels defeated Bret Hart in sudden-death overtime after a scoreless 60-minute Iron Man Match.',
        historical_significance: 'Defined the peak of the New Generation technical era before the Attitude explosion.',
        source_references: 'Wikipedia: WrestleMania XII; Cagematch.net Anaheim event log',
      },
      {
        slug: 'survivor-series-1996',
        name: 'Survivor Series (1996)',
        tagline: "Bret Hart's Return vs. The Rattlesnake",
        event_type: 'Pay-Per-View',
        event_date: '1996-11-17',
        venue: 'Madison Square Garden',
        city: 'New York City, New York',
        country: 'USA',
        attendance: 18647,
        era_id: eraMap['golden-era'],
        poster_theme: 'crimson',
        poster_url: '/images/events/montreal-clash-1997.svg',
        featured: false,
        summary: 'Bret Hart returned after an eight-month hiatus to defeat Stone Cold Steve Austin in a #1 Contender bout.',
        historical_significance: 'Also featured the debut of Dwayne Johnson (Rocky Maivia) in Madison Square Garden.',
        source_references: 'Wikipedia: Survivor Series (1996); Cagematch.net MSG results',
      },
      {
        slug: 'wrestlemania-13',
        name: 'WrestleMania 13',
        tagline: 'The Iconic Double Turn Submission Classic',
        event_type: 'Pay-Per-View',
        event_date: '1997-03-23',
        venue: 'Rosemont Horizon',
        city: 'Rosemont, Illinois',
        country: 'USA',
        attendance: 18197,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'crimson',
        poster_url: '/images/events/steel-cage-1998.svg',
        featured: true,
        summary: 'Bret Hart defeated Stone Cold Steve Austin in a No Disqualification Submission Match officiated by Ken Shamrock.',
        historical_significance: 'Widely ranked among the greatest matches in wrestling history, transforming Austin into wrestling’s top anti-hero.',
        source_references: 'Wikipedia: WrestleMania 13; Cagematch.net Rosemont Horizon match card',
      },
      {
        slug: 'iyh-revenge-of-the-taker-1997',
        name: 'In Your House 14: Revenge of the Taker',
        tagline: 'Austin vs. Hart WrestleMania Rematch',
        event_type: 'Pay-Per-View',
        event_date: '1997-04-20',
        venue: 'Rochester Community War Memorial',
        city: 'Rochester, New York',
        country: 'USA',
        attendance: 6477,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'crimson',
        poster_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        summary: 'Stone Cold Steve Austin won by disqualification against Bret Hart following interference from the reunited Hart Foundation.',
        historical_significance: 'Capped the singles trilogy between Austin and Bret Hart as Austin solidified top babyface momentum.',
        source_references: 'Wikipedia: In Your House 14: Revenge of the Taker; ProFightDB',
      },
      {
        slug: 'badd-blood-iyh-1997',
        name: 'Badd Blood: In Your House (1997)',
        tagline: 'Birth of Hell in a Cell & Arrival of Kane',
        event_type: 'Pay-Per-View',
        event_date: '1997-10-05',
        venue: 'Kiel Center',
        city: 'St. Louis, Missouri',
        country: 'USA',
        attendance: 21151,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'crimson',
        poster_url: '/images/events/steel-cage-1998.svg',
        featured: true,
        summary: 'Shawn Michaels defeated The Undertaker in the first-ever Hell in a Cell match when Kane made his shocking debut.',
        historical_significance: 'Simultaneously launched Hell in a Cell and ignited The Undertaker vs. Kane saga.',
        source_references: 'Wikipedia: Badd Blood: In Your House; Cagematch.net St. Louis event log',
      },
      {
        slug: 'survivor-series-1997',
        name: 'Survivor Series (1997)',
        tagline: 'Montreal Championship Clash',
        event_type: 'Pay-Per-View',
        event_date: '1997-11-09',
        venue: 'Molson Centre',
        city: 'Montreal, Quebec',
        country: 'Canada',
        attendance: 20593,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'crimson',
        poster_url: '/images/events/montreal-clash-1997.svg',
        featured: false,
        summary: 'Shawn Michaels captured the WWF Championship from Bret Hart in the controversial Montreal Screwjob finish.',
        historical_significance: 'Forever altered wrestling backstage politics, Hart’s departure, and the birth of the Mr. McMahon authority character.',
        source_references: 'Wikipedia: Survivor Series (1997) & Montreal Screwjob',
      },
      {
        slug: 'dx-iyh-1997',
        name: 'D-Generation X: In Your House',
        tagline: 'Austin vs. Rock First PPV Title Clash',
        event_type: 'Pay-Per-View',
        event_date: '1997-12-07',
        venue: 'Springfield Civic Center',
        city: 'Springfield, Massachusetts',
        country: 'USA',
        attendance: 6358,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'gold',
        poster_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        summary: 'Stone Cold Steve Austin retained the Intercontinental Championship against The Rock using his pickup truck mid-brawl.',
        historical_significance: 'Marked the very first PPV collision between The Rock and Stone Cold Steve Austin.',
        source_references: 'Wikipedia: D-Generation X: In Your House; Cagematch.net match card',
      },
      {
        slug: 'royal-rumble-1998',
        name: 'Royal Rumble (1998)',
        tagline: 'The Casket Inferno in San Jose',
        event_type: 'Pay-Per-View',
        event_date: '1998-01-18',
        venue: 'San Jose Arena',
        city: 'San Jose, California',
        country: 'USA',
        attendance: 18542,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'crimson',
        poster_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        summary: 'Shawn Michaels retained the WWF Championship against The Undertaker in a Casket Match after Kane interfered and set the casket ablaze.',
        historical_significance: 'Sideline Shawn Michaels’ back for four years while escalating Undertaker vs. Kane.',
        source_references: 'Wikipedia: Royal Rumble (1998); Cagematch.net',
      },
      {
        slug: 'wrestlemania-xiv-1998',
        name: 'WrestleMania XIV',
        tagline: 'Austin Era Arrives & Undertaker vs. Kane I',
        event_type: 'Pay-Per-View',
        event_date: '1998-03-29',
        venue: 'FleetCenter',
        city: 'Boston, Massachusetts',
        country: 'USA',
        attendance: 19028,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'crimson',
        poster_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        summary: 'The Undertaker defeated Kane after three Tombstones, while Stone Cold Steve Austin won his first WWF Championship from Shawn Michaels.',
        historical_significance: 'Cemented WrestleMania’s Attitude Era turnaround.',
        source_references: 'Wikipedia: WrestleMania XIV; Cagematch.net Boston results',
      },
      {
        slug: 'unforgiven-1998',
        name: 'Unforgiven: In Your House (1998)',
        tagline: 'The First-Ever Inferno Match',
        event_type: 'Pay-Per-View',
        event_date: '1998-04-26',
        venue: 'Greensboro Coliseum',
        city: 'Greensboro, North Carolina',
        country: 'USA',
        attendance: 21427,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'crimson',
        poster_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        summary: 'The Undertaker defeated Kane in the inaugural Inferno Match surrounded by a ring of real fire.',
        historical_significance: 'Introduced one of wrestling’s most dangerous stipulation concepts.',
        source_references: 'Wikipedia: Unforgiven: In Your House',
      },
      {
        slug: 'king-of-the-ring-1998',
        name: 'King of the Ring (1998)',
        tagline: 'Hell in a Cell & First Blood',
        event_type: 'Pay-Per-View',
        event_date: '1998-06-28',
        venue: 'Civic Arena',
        city: 'Pittsburgh, Pennsylvania',
        country: 'USA',
        attendance: 17087,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'crimson',
        poster_url: '/images/events/steel-cage-1998.svg',
        featured: true,
        summary: 'The Undertaker defeated Mankind in the unforgettable Hell in a Cell classic, and Kane defeated Stone Cold Steve Austin in a First Blood match.',
        historical_significance: 'Home to Mankind’s two death-defying cell plunges that became immortalized worldwide.',
        source_references: 'Wikipedia: King of the Ring (1998); Cagematch.net Pittsburgh',
      },
      {
        slug: 'fully-loaded-1998',
        name: 'Fully Loaded: In Your House (1998)',
        tagline: '30-Minute Two-out-of-Three Falls Deadlock',
        event_type: 'Pay-Per-View',
        event_date: '1998-07-26',
        venue: 'Selland Arena',
        city: 'Fresno, California',
        country: 'USA',
        attendance: 9855,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'gold',
        poster_url: '/images/events/backlash-2000.svg',
        featured: false,
        summary: 'The Rock and Triple H fought to a dramatic 30-minute time-limit draw for the Intercontinental Championship.',
        historical_significance: 'Set up their historic MSG Ladder Match showdown one month later.',
        source_references: 'Wikipedia: Fully Loaded: In Your House; HistoryofWWE',
      },
      {
        slug: 'summerslam-1998',
        name: 'SummerSlam (1998)',
        tagline: 'Madison Square Garden Ladder War',
        event_type: 'Pay-Per-View',
        event_date: '1998-08-30',
        venue: 'Madison Square Garden',
        city: 'New York City, New York',
        country: 'USA',
        attendance: 21588,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'gold',
        poster_url: '/images/events/backlash-2000.svg',
        featured: false,
        summary: 'Triple H won the Intercontinental Championship from The Rock in a fierce Madison Square Garden Ladder Match.',
        historical_significance: 'Proved Triple H and The Rock were future WrestleMania headliners.',
        source_references: 'Wikipedia: SummerSlam (1998)',
      },
      {
        slug: 'wrestlemania-xv-1999',
        name: 'WrestleMania XV',
        tagline: 'The Raging Climax in Philadelphia',
        event_type: 'Pay-Per-View',
        event_date: '1999-03-28',
        venue: 'First Union Center',
        city: 'Philadelphia, Pennsylvania',
        country: 'USA',
        attendance: 20276,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'crimson',
        poster_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        summary: 'Stone Cold Steve Austin defeated The Rock in a No Disqualification match to reclaim the WWF Championship.',
        historical_significance: 'First of three historic WrestleMania main events between Rock and Austin.',
        source_references: 'Wikipedia: WrestleMania XV',
      },
      {
        slug: 'backlash-1999',
        name: 'Backlash (1999)',
        tagline: 'No Holds Barred Championship Rematch',
        event_type: 'Pay-Per-View',
        event_date: '1999-04-25',
        venue: 'Providence Civic Center',
        city: 'Providence, Rhode Island',
        country: 'USA',
        attendance: 10939,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'crimson',
        poster_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        summary: 'Stone Cold Steve Austin retained the WWF Championship against The Rock despite Shane McMahon serving as guest referee.',
        historical_significance: 'Closed their 1999 Spring championship feud with Austin firmly on top.',
        source_references: 'Wikipedia: Backlash (1999)',
      },
      {
        slug: 'backlash-2000',
        name: 'Backlash (2000)',
        tagline: "The People's Champion Topples the Regime",
        event_type: 'Pay-Per-View',
        event_date: '2000-04-30',
        venue: 'MCI Center',
        city: 'Washington, D.C.',
        country: 'USA',
        attendance: 19101,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'crimson',
        poster_url: '/images/events/backlash-2000.svg',
        featured: false,
        summary: 'With Stone Cold Steve Austin clearing the McMahon-Helmsley interference, The Rock pinned Triple H to capture the WWF Championship.',
        historical_significance: 'Delivered the climactic title payoff fans had demanded since WrestleMania 2000.',
        source_references: 'Wikipedia: Backlash (2000)',
      },
      {
        slug: 'judgment-day-2000',
        name: 'Judgment Day (2000)',
        tagline: '60-Minute Iron Man Championship War',
        event_type: 'Pay-Per-View',
        event_date: '2000-05-21',
        venue: 'Freedom Hall',
        city: 'Louisville, Kentucky',
        country: 'USA',
        attendance: 16827,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'gold',
        poster_url: '/images/events/backlash-2000.svg',
        featured: false,
        summary: 'Triple H defeated The Rock 6–5 in a grueling 60-Minute Iron Man Match officiated by Shawn Michaels as The Undertaker returned.',
        historical_significance: 'Combined classic Iron Man pacing with the blockbuster debut of Undertaker’s American Badass persona.',
        source_references: 'Wikipedia: Judgment Day (2000)',
      },
      {
        slug: 'king-of-the-ring-2000',
        name: 'King of the Ring (2000)',
        tagline: 'Six-Man Tag Championship Stakes',
        event_type: 'Pay-Per-View',
        event_date: '2000-06-25',
        venue: 'FleetCenter',
        city: 'Boston, Massachusetts',
        country: 'USA',
        attendance: 17651,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'gold',
        poster_url: '/images/events/backlash-2000.svg',
        featured: false,
        summary: 'The Rock teamed with The Undertaker and Kane to defeat Triple H, Vince McMahon, and Shane McMahon, winning the WWF Championship for The Rock.',
        historical_significance: 'Kept the 2000 championship feud unpredictable with rare multi-man title rules.',
        source_references: 'Wikipedia: King of the Ring (2000)',
      },
      {
        slug: 'summerslam-2000',
        name: 'SummerSlam (2000)',
        tagline: 'Triple Threat Championship Main Event',
        event_type: 'Pay-Per-View',
        event_date: '2000-08-27',
        venue: 'Raleigh Entertainment and Sports Arena',
        city: 'Raleigh, North Carolina',
        country: 'USA',
        attendance: 18124,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'crimson',
        poster_url: '/images/events/backlash-2000.svg',
        featured: false,
        summary: 'The Rock successfully defended the WWF Championship against Triple H and Kurt Angle in Raleigh.',
        historical_significance: 'Concluded the intense 2000 Rock vs. Triple H summer main-event series.',
        source_references: 'Wikipedia: SummerSlam (2000)',
      },
      {
        slug: 'wrestlemania-x-seven-2001',
        name: 'WrestleMania X-Seven',
        tagline: 'Greatest Spectacle in the Houston Astrodome',
        event_type: 'Pay-Per-View',
        event_date: '2001-04-01',
        venue: 'Reliant Astrodome',
        city: 'Houston, Texas',
        country: 'USA',
        attendance: 67925,
        era_id: eraMap['attitude-warfare'],
        poster_theme: 'gold',
        poster_url: '/images/events/grand-spectacle-17.svg',
        featured: true,
        summary: 'Stone Cold Steve Austin defeated The Rock in a No Disqualification match after forming a shocking alliance with Mr. McMahon.',
        historical_significance: 'Widely regarded as the peak pay-per-view of the Attitude Era.',
        source_references: 'Wikipedia: WrestleMania X-Seven',
      },
      {
        slug: 'summerslam-2002',
        name: 'SummerSlam (2002)',
        tagline: "Shawn Michaels' Four-Year Comeback Street Fight",
        event_type: 'Pay-Per-View',
        event_date: '2002-08-25',
        venue: 'Nassau Veterans Memorial Coliseum',
        city: 'Uniondale, New York',
        country: 'USA',
        attendance: 14797,
        era_id: eraMap['ruthless-iron-era'],
        poster_theme: 'crimson',
        poster_url: '/images/events/backlash-2000.svg',
        featured: false,
        summary: 'Shawn Michaels defeated Triple H in a brutal Unsanctioned Street Fight before Triple H assaulted his back with a sledgehammer.',
        historical_significance: 'Launched Michaels’ acclaimed second career run and a two-year war with Triple H.',
        source_references: 'Wikipedia: SummerSlam (2002)',
      },
      {
        slug: 'armageddon-2002',
        name: 'Armageddon (2002)',
        tagline: 'Three Stages of Hell for the World Title',
        event_type: 'Pay-Per-View',
        event_date: '2002-12-15',
        venue: 'Office Depot Center',
        city: 'Sunrise, Florida',
        country: 'USA',
        attendance: 9000,
        era_id: eraMap['ruthless-iron-era'],
        poster_theme: 'crimson',
        poster_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        summary: 'Triple H reclaimed the World Heavyweight Championship from Shawn Michaels across Street Fight, Steel Cage, and Ladder falls.',
        historical_significance: 'Demonstrated Michaels’ enduring toughness across three consecutive brutal stipulations.',
        source_references: 'Wikipedia: Armageddon (2002)',
      },
      {
        slug: 'wrestlemania-xix-2003',
        name: 'WrestleMania XIX',
        tagline: 'Seattle Trilogy Conclusion',
        event_type: 'Pay-Per-View',
        event_date: '2003-03-30',
        venue: 'Safeco Field',
        city: 'Seattle, Washington',
        country: 'USA',
        attendance: 54097,
        era_id: eraMap['ruthless-iron-era'],
        poster_theme: 'crimson',
        poster_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        summary: 'The Rock finally pinned Stone Cold Steve Austin on the WrestleMania stage in Austin’s last match for 19 years.',
        historical_significance: 'Provided an unforgettable farewell trilogy chapter at Safeco Field.',
        source_references: 'Wikipedia: WrestleMania XIX',
      },
      {
        slug: 'royal-rumble-2004',
        name: 'Royal Rumble (2004)',
        tagline: 'Last Man Standing Stalemate in Philadelphia',
        event_type: 'Pay-Per-View',
        event_date: '2004-01-25',
        venue: 'Wachovia Center',
        city: 'Philadelphia, Pennsylvania',
        country: 'USA',
        attendance: 17289,
        era_id: eraMap['ruthless-iron-era'],
        poster_theme: 'crimson',
        poster_url: '/images/events/backlash-2000.svg',
        featured: false,
        summary: 'Triple H and Shawn Michaels fought to a Last Man Standing draw after a brutal double Sweet Chin Music knock-down.',
        historical_significance: 'Deepened the blood rivalry ahead of their June Hell in a Cell finale.',
        source_references: 'Wikipedia: Royal Rumble (2004)',
      },
      {
        slug: 'wrestlemania-xx-2004',
        name: 'WrestleMania XX',
        tagline: 'The Deadman Returns in Madison Square Garden',
        event_type: 'Pay-Per-View',
        event_date: '2004-03-14',
        venue: 'Madison Square Garden',
        city: 'New York City, New York',
        country: 'USA',
        attendance: 20000,
        era_id: eraMap['ruthless-iron-era'],
        poster_theme: 'gold',
        poster_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        summary: 'Accompanied by Paul Bearer, The Undertaker returned to his Deadman persona and defeated Kane at Madison Square Garden.',
        historical_significance: 'Rebuilt Undertaker’s WrestleMania Streak momentum inside wrestling’s most famous arena.',
        source_references: 'Wikipedia: WrestleMania XX',
      },
      {
        slug: 'bad-blood-2004',
        name: 'Bad Blood (2004)',
        tagline: '47-Minute Hell in a Cell Finale',
        event_type: 'Pay-Per-View',
        event_date: '2004-06-13',
        venue: 'Nationwide Arena',
        city: 'Columbus, Ohio',
        country: 'USA',
        attendance: 9000,
        era_id: eraMap['ruthless-iron-era'],
        poster_theme: 'crimson',
        poster_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        summary: 'Triple H defeated Shawn Michaels after two Pedigrees in the longest Hell in a Cell match of that era (47 minutes).',
        historical_significance: 'Brought definitive closure to their 2002–2004 blood feud.',
        source_references: 'Wikipedia: Bad Blood (2004)',
      },
      {
        slug: 'wrestlemania-25-2009',
        name: 'WrestleMania 25',
        tagline: 'Light vs. Dark in Houston',
        event_type: 'Pay-Per-View',
        event_date: '2009-04-05',
        venue: 'Reliant Stadium',
        city: 'Houston, Texas',
        country: 'USA',
        attendance: 72744,
        era_id: eraMap['ruthless-iron-era'],
        poster_theme: 'gold',
        poster_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        summary: 'The Undertaker defeated Shawn Michaels in an instant WrestleMania classic to reach 17–0.',
        historical_significance: 'Widely hailed as one of the finest WrestleMania matches ever staged.',
        source_references: 'Wikipedia: WrestleMania 25',
      },
      {
        slug: 'wrestlemania-xxvi-2010',
        name: 'WrestleMania XXVI',
        tagline: 'Streak vs. Career in Arizona',
        event_type: 'Pay-Per-View',
        event_date: '2010-03-28',
        venue: 'University of Phoenix Stadium',
        city: 'Glendale, Arizona',
        country: 'USA',
        attendance: 72219,
        era_id: eraMap['ruthless-iron-era'],
        poster_theme: 'crimson',
        poster_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        summary: 'The Undertaker defeated Shawn Michaels in a No Disqualification Streak vs. Career main event, forcing Michaels into retirement.',
        historical_significance: 'One of the most emotional main events in wrestling history.',
        source_references: 'Wikipedia: WrestleMania XXVI',
      },
      {
        slug: 'bragging-rights-2010',
        name: 'Bragging Rights (2010)',
        tagline: 'Buried Alive Brothers War',
        event_type: 'Pay-Per-View',
        event_date: '2010-10-24',
        venue: 'Target Center',
        city: 'Minneapolis, Minnesota',
        country: 'USA',
        attendance: 9000,
        era_id: eraMap['ruthless-iron-era'],
        poster_theme: 'crimson',
        poster_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        summary: 'Kane retained the World Heavyweight Championship by burying The Undertaker with intervention from The Nexus.',
        historical_significance: 'Concluded the brothers’ 2010 World Heavyweight Championship feud.',
        source_references: 'Wikipedia: Bragging Rights (2010)',
      },
    ];

    const eventMap = {};
    for (const ev of eventsData) {
      const res = await client.query(
        `INSERT INTO events
          (slug, name, tagline, event_type, event_date, venue, city, country, attendance, era_id,
           summary, historical_significance, poster_theme, poster_url, featured, source_references, verification_status, is_published)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'verified',TRUE)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name,
           tagline = EXCLUDED.tagline,
           event_type = EXCLUDED.event_type,
           event_date = EXCLUDED.event_date,
           venue = EXCLUDED.venue,
           city = EXCLUDED.city,
           country = EXCLUDED.country,
           attendance = EXCLUDED.attendance,
           era_id = EXCLUDED.era_id,
           summary = EXCLUDED.summary,
           historical_significance = EXCLUDED.historical_significance,
           poster_theme = EXCLUDED.poster_theme,
           poster_url = EXCLUDED.poster_url,
           featured = EXCLUDED.featured,
           source_references = EXCLUDED.source_references,
           verification_status = 'verified',
           is_published = TRUE,
           updated_at = CURRENT_TIMESTAMP
         RETURNING id, slug`,
        [
          ev.slug, ev.name, ev.tagline, ev.event_type, ev.event_date, ev.venue, ev.city,
          ev.country, ev.attendance, ev.era_id, ev.summary, ev.historical_significance,
          ev.poster_theme, ev.poster_url, ev.featured, ev.source_references,
        ]
      );
      eventMap[res.rows[0].slug] = res.rows[0].id;
    }

    // 6. Upsert ALL 8 Initial Historical Rivalries + Complete Storyline Chapters, Moments, & Verified Matches
    const rivalriesData = [
      {
        slug: 'the-rock-vs-stone-cold-steve-austin',
        title: 'The Rock vs. Stone Cold Steve Austin',
        subtitle: 'The Defining Icons of Attitude Warfare',
        rivalry_period: '1997–2003',
        start_year: 1997,
        end_year: 2003,
        start_date: '1997-11-17',
        end_date: '2003-03-30',
        era_id: eraMap['attitude-warfare'],
        status: 'Classic',
        intensity_rating: 10,
        featured: true,
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        summary:
          'Spanning six years and three WrestleMania main events, Stone Cold Steve Austin and The Rock pushed Monday Night Warfare into mainstream pop culture history.',
        historical_background:
          'Austin and Johnson rose concurrently from the mid-card in 1997—Austin as an anti-authority brawler and The Rock as the flamboyant Nation of Domination standout—creating two poles of charisma that drew the largest stadium gates of the era.',
        how_it_started:
          'Their feud began over the Intercontinental Championship in late 1997 when The Rock stole Austin’s belt after Austin opted to forfeit rather than risk injury, culminating in a pickup-truck brawl at D-Generation X: In Your House.',
        reason_behind_rivalry:
          'Supremacy as the top championship draw and locker-room standard-bearer of an era defined by Vince McMahon’s corporate interference.',
        important_confrontations:
          'Bridge pickup toss of the Intercontinental belt (Dec 1997), beer-truck dousing on Raw (Mar 1999), bridge throw prior to Backlash 1999, and WrestleMania X-Seven’s "My Way" build.',
        championship_implications:
          'Both the Intercontinental Championship and the WWF Championship changed hands repeatedly in their encounters, culminating in Austin’s shock heel turn with Mr. McMahon at WrestleMania X-Seven.',
        turning_points:
          'The Rock joining The Corporation in 1998, turning fan favorite in 1999, Austin uniting with Vince McMahon in Houston in 2001, and The Rock defeating Austin cleanly in 2003.',
        how_it_ended:
          'In the co-main event of WrestleMania XIX on March 30, 2003 at Safeco Field in Seattle, The Rock defeated Austin after three Rock Bottoms in what stood as Austin’s final match for 19 years.',
        outcome:
          'Austin defeated The Rock at WrestleMania XV and WrestleMania X-Seven, while The Rock finally conquered Austin cleanly in their WrestleMania XIX farewell trilogy.',
        legacy_impact:
          'Widely recognized as the benchmark rivalry of the Attitude Era and one of the greatest three-act WrestleMania series ever staged.',
        source_references:
          'Wikipedia: Austin–Rock rivalry; Cagematch.net match logs (DX IYH 1997, WrestleMania XV, Backlash 1999, WrestleMania X-Seven, WrestleMania XIX)',
        participants: [
          { slug: 'the-rock', side: 'A', role_label: "The People's Champion" },
          { slug: 'stone-cold-steve-austin', side: 'B', role_label: 'The Texas Rattlesnake' },
        ],
        moments: [
          {
            event_slug: 'dx-iyh-1997',
            moment_date: '1997-12-07',
            title: 'Intercontinental Pickup Truck Brawl',
            description: 'Austin pinned The Rock to retain the Intercontinental Championship after ramming a pickup truck near ringside.',
            significance_order: 1,
          },
          {
            event_slug: 'wrestlemania-xv-1999',
            moment_date: '1999-03-28',
            title: 'WrestleMania XV Main Event Clash',
            description: 'Austin overcame Corporate interference in a No Disqualification bout to capture the WWF Championship in Philadelphia.',
            significance_order: 2,
          },
          {
            event_slug: 'wrestlemania-x-seven-2001',
            moment_date: '2001-04-01',
            title: 'Astrodome Handshake Shock',
            description: 'Austin defeated The Rock in Houston with a steel chair assisted by his longtime rival Vince McMahon.',
            significance_order: 3,
          },
          {
            event_slug: 'wrestlemania-xix-2003',
            moment_date: '2003-03-30',
            title: 'Safeco Field Trilogy Finale',
            description: 'The Rock defeated Austin in Seattle to close their legendary WrestleMania trilogy.',
            significance_order: 4,
          },
        ],
        matches: [
          {
            event_slug: 'dx-iyh-1997',
            championship_slug: 'intercontinental-legacy-championship',
            winner_slug: 'stone-cold-steve-austin',
            match_order: 5,
            match_type: 'Singles',
            stipulation: 'Intercontinental Championship Match',
            title_on_line: true,
            duration_minutes: 6,
            rating: 3.5,
            summary: 'Austin pinned The Rock following Stunner and referee distraction around Austin’s pickup truck.',
            result_summary: 'Stone Cold Steve Austin defeated The Rock by pinfall',
            historical_significance: 'First singles pay-per-view bout in the Austin vs. Rock rivalry.',
            participants: ['stone-cold-steve-austin', 'the-rock'],
          },
          {
            event_slug: 'wrestlemania-xv-1999',
            championship_slug: 'world-heavyweight-war-championship',
            winner_slug: 'stone-cold-steve-austin',
            match_order: 10,
            match_type: 'No Disqualification',
            stipulation: 'No Disqualification WWF Championship Match',
            title_on_line: true,
            duration_minutes: 17,
            rating: 4.5,
            summary: 'Austin struck a Stunner after Mankind served as fair replacement referee.',
            result_summary: 'Stone Cold Steve Austin defeated The Rock to win the WWF Championship',
            historical_significance: 'First of three WrestleMania clashes between Rock and Austin.',
            participants: ['stone-cold-steve-austin', 'the-rock'],
          },
          {
            event_slug: 'backlash-1999',
            championship_slug: 'world-heavyweight-war-championship',
            winner_slug: 'stone-cold-steve-austin',
            match_order: 10,
            match_type: 'No Holds Barred',
            stipulation: 'No Holds Barred WWF Championship Match (Shane McMahon Guest Referee)',
            title_on_line: true,
            duration_minutes: 17,
            rating: 4.25,
            summary: 'Austin overcame Shane McMahon’s biased officiating and Vince McMahon’s return of the Smoking Skull belt.',
            result_summary: 'Stone Cold Steve Austin defeated The Rock to retain',
            historical_significance: 'Concluded Austin and The Rock’s 1999 spring world title series.',
            participants: ['stone-cold-steve-austin', 'the-rock'],
          },
          {
            event_slug: 'wrestlemania-x-seven-2001',
            championship_slug: 'world-heavyweight-war-championship',
            winner_slug: 'stone-cold-steve-austin',
            match_order: 11,
            match_type: 'No Disqualification',
            stipulation: 'No Disqualification WWF Championship Match',
            title_on_line: true,
            duration_minutes: 28,
            rating: 4.75,
            summary: 'Austin battered The Rock with 16 steel chair shots courtesy of Mr. McMahon.',
            result_summary: 'Stone Cold Steve Austin defeated The Rock to win the WWF Championship',
            historical_significance: 'Closed the Attitude Era boom with Austin’s shocking Houston heel turn.',
            participants: ['stone-cold-steve-austin', 'the-rock'],
          },
          {
            event_slug: 'wrestlemania-xix-2003',
            championship_slug: null,
            winner_slug: 'the-rock',
            match_order: 10,
            match_type: 'Singles',
            stipulation: 'Standard Singles Match',
            title_on_line: false,
            duration_minutes: 18,
            rating: 4.5,
            summary: 'The Rock pinned Austin after a third Rock Bottom in a fierce emotional battle.',
            result_summary: 'The Rock defeated Stone Cold Steve Austin by pinfall',
            historical_significance: 'The Rock’s first WrestleMania win over Austin and Austin’s final match for 19 years.',
            participants: ['the-rock', 'stone-cold-steve-austin'],
          },
        ],
      },
      {
        slug: 'the-undertaker-vs-kane',
        title: 'The Undertaker vs. Kane',
        subtitle: 'Blood, Fire, and the Brothers of Destruction',
        rivalry_period: '1997–2010',
        start_year: 1997,
        end_year: 2010,
        start_date: '1997-10-05',
        end_date: '2010-10-24',
        era_id: eraMap['attitude-warfare'],
        status: 'Classic',
        intensity_rating: 10,
        featured: true,
        banner_image_url: '/images/events/steel-cage-1998.svg',
        summary:
          'A Gothic family mythology spanning Inferno rings of fire, WrestleMania classics, Madison Square Garden comebacks, and a Buried Alive war.',
        historical_background:
          'Introduced by Paul Bearer in 1997 as Undertaker’s scarred half-brother who survived a childhood funeral-parlor fire, Kane became the rare monster capable of matching The Phenom physically.',
        how_it_started:
          'Kane debuted on October 5, 1997 at Badd Blood: In Your House by ripping off the Hell in a Cell door and Tombstoning The Undertaker.',
        reason_behind_rivalry:
          'Long-buried family vengeance manipulated by Paul Bearer, testing The Undertaker’s vow never to raise a hand against his own blood.',
        important_confrontations:
          'Badd Blood debut (Oct 1997), Royal Rumble Casket Blaze (Jan 1998), the first Inferno Match (Apr 1998), WrestleMania XX return (Mar 2004), and Bragging Rights 2010.',
        championship_implications:
          'Repeatedly shaped WWF Championship, World Heavyweight Championship, and World Tag Team Championship storylines whenever the brothers collided or aligned.',
        turning_points:
          'Undertaker agreeing to fight Kane at WrestleMania XIV, the brothers uniting as The Brothers of Destruction in 2001, and Kane’s 2010 World Title betrayal.',
        how_it_ended:
          'Kane defeated The Undertaker in a Buried Alive match at Bragging Rights 2010 (with Nexus interference), though they later reconciled to team intermittently years later.',
        outcome:
          'The Undertaker defeated Kane twice at WrestleMania (XIV and XX) and won the first Inferno Match, while Kane captured the 2010 Buried Alive clash.',
        legacy_impact:
          'Wrestling’s longest-running supernatural sibling mythology, balancing horror theater with heavyweight spectacle.',
        source_references:
          'Wikipedia: Brothers of Destruction; Cagematch.net match archive (WrestleMania XIV, Unforgiven 1998, WrestleMania XX, Bragging Rights 2010)',
        participants: [
          { slug: 'the-undertaker', side: 'A', role_label: 'The Phenom' },
          { slug: 'kane', side: 'B', role_label: 'The Big Red Machine' },
        ],
        moments: [
          {
            event_slug: 'badd-blood-iyh-1997',
            moment_date: '1997-10-05',
            title: 'Kane Tears Down the Hell in a Cell Door',
            description: 'Led by Paul Bearer, Kane debuted in St. Louis and Tombstoned The Undertaker.',
            significance_order: 1,
          },
          {
            event_slug: 'wrestlemania-xiv-1998',
            moment_date: '1998-03-29',
            title: 'Brother vs. Brother at WrestleMania XIV',
            description: 'The Undertaker needed three Tombstone Piledrivers to finally pin Kane in Boston.',
            significance_order: 2,
          },
          {
            event_slug: 'unforgiven-1998',
            moment_date: '1998-04-26',
            title: 'First-Ever Inferno Match',
            description: 'Ringside flames surrounded the squared circle in Greensboro until Kane’s arm caught fire.',
            significance_order: 3,
          },
          {
            event_slug: 'bragging-rights-2010',
            moment_date: '2010-10-24',
            title: 'Buried Alive World Title War',
            description: 'Kane retained the World Heavyweight Championship after burying The Undertaker in Minneapolis.',
            significance_order: 4,
          },
        ],
        matches: [
          {
            event_slug: 'wrestlemania-xiv-1998',
            championship_slug: null,
            winner_slug: 'the-undertaker',
            match_order: 8,
            match_type: 'Singles',
            stipulation: 'Standard Singles Match',
            title_on_line: false,
            duration_minutes: 17,
            rating: 4.0,
            summary: 'Undertaker struck three Tombstone Piledrivers after Kane kicked out of two.',
            result_summary: 'The Undertaker defeated Kane by pinfall',
            historical_significance: 'First singles match between the brothers on WrestleMania’s grand stage.',
            participants: ['the-undertaker', 'kane'],
          },
          {
            event_slug: 'unforgiven-1998',
            championship_slug: null,
            winner_slug: 'the-undertaker',
            match_order: 8,
            match_type: 'Inferno Match',
            stipulation: 'First-Ever Inferno Match',
            title_on_line: false,
            duration_minutes: 16,
            rating: 3.75,
            summary: 'Undertaker ignited Kane’s arm on the perimeter flames to secure victory.',
            result_summary: 'The Undertaker defeated Kane by Ring of Fire',
            historical_significance: 'Inaugural Inferno Match in professional wrestling.',
            participants: ['the-undertaker', 'kane'],
          },
          {
            event_slug: 'wrestlemania-xx-2004',
            championship_slug: null,
            winner_slug: 'the-undertaker',
            match_order: 8,
            match_type: 'Singles',
            stipulation: 'Deadman Return Match (Paul Bearer at Ringside)',
            title_on_line: false,
            duration_minutes: 7,
            rating: 3.5,
            summary: 'Returning in full Deadman aura inside MSG, Undertaker pinned Kane cleanly.',
            result_summary: 'The Undertaker defeated Kane by pinfall',
            historical_significance: 'Rebirth of the classic Undertaker persona at WrestleMania XX.',
            participants: ['the-undertaker', 'kane'],
          },
          {
            event_slug: 'bragging-rights-2010',
            championship_slug: 'world-heavyweight-war-championship',
            winner_slug: 'kane',
            match_order: 8,
            match_type: 'Buried Alive',
            stipulation: 'Buried Alive World Heavyweight Championship Match',
            title_on_line: true,
            duration_minutes: 17,
            rating: 3.75,
            summary: 'With interference from The Nexus, Kane chokeslammed Undertaker into the grave.',
            result_summary: 'Kane defeated The Undertaker to retain',
            historical_significance: 'Closed their 2010 World Title trilogy.',
            participants: ['kane', 'the-undertaker'],
          },
        ],
      },
      {
        slug: 'shawn-michaels-vs-bret-hart',
        title: 'Shawn Michaels vs. Bret Hart',
        subtitle: 'Iron Man Brilliance to the Montreal Storm',
        rivalry_period: '1992–1997',
        start_year: 1992,
        end_year: 1997,
        start_date: '1992-11-25',
        end_date: '1997-11-09',
        era_id: eraMap['golden-era'],
        status: 'Classic',
        intensity_rating: 10,
        featured: true,
        banner_image_url: '/images/events/montreal-clash-1997.svg',
        summary:
          'Pure technical artistry and personal animosity collided across five years, moving from a 60-minute WrestleMania XII marathon to the controversial Montreal Screwjob.',
        historical_background:
          'Hart and Michaels represented contrasting styles and backstage philosophies as the company transitioned from towering heavyweights to smaller, athletic ring generals in the 1990s.',
        how_it_started:
          'Their rivalry began as respectful competition over the WWF Championship at Survivor Series 1992 in Richfield, Ohio, where Hart forced Michaels to tap to the Sharpshooter.',
        reason_behind_rivalry:
          'Real-life creative tension over locker-room leadership, top spotlight, and the future direction of television programming.',
        important_confrontations:
          'Survivor Series 1992 title clash, WrestleMania XII 60-Minute Iron Man classic (1996), backstage friction throughout 1997, and Survivor Series 1997 in Montreal.',
        championship_implications:
          'Each of their three major pay-per-view bouts centered on the WWF Championship.',
        turning_points:
          'Michaels realizing his "Boyhood Dream" in Anaheim overtime in 1996, and Hart’s imminent contract departure to WCW ahead of November 1997.',
        how_it_ended:
          'Concluded on November 9, 1997 at Survivor Series in Montreal when Vince McMahon ordered the bell rung without Hart submitting—after which Hart departed for WCW until their real-life 2010 reconciliation.',
        outcome:
          'Hart defeated Michaels at Survivor Series 1992, while Michaels captured both the WrestleMania XII Iron Man match and the Survivor Series 1997 title switch.',
        legacy_impact:
          'Changed wrestling storytelling forever by ushering in the Attitude Era and the villainous Mr. McMahon authority persona.',
        source_references:
          'Wikipedia: Bret Hart–Shawn Michaels rivalry & Montreal Screwjob; Cagematch.net (Survivor Series 1992, WrestleMania XII, Survivor Series 1997)',
        participants: [
          { slug: 'shawn-michaels', side: 'A', role_label: 'The Heartbreak Kid' },
          { slug: 'bret-hart', side: 'B', role_label: 'The Excellence of Execution' },
        ],
        moments: [
          {
            event_slug: 'survivor-series-1992',
            moment_date: '1992-11-25',
            title: 'Richfield Coliseum Title Defense',
            description: 'Hart submitted Michaels in the Sharpshooter in their inaugural PPV championship clash.',
            significance_order: 1,
          },
          {
            event_slug: 'wrestlemania-xii-1996',
            moment_date: '1996-03-31',
            title: '60-Minute Iron Man Overtime',
            description: 'Michaels connected with Sweet Chin Music in sudden-death overtime in Anaheim.',
            significance_order: 2,
          },
          {
            event_slug: 'survivor-series-1997',
            moment_date: '1997-11-09',
            title: 'Montreal Screwjob',
            description: 'The bell rang prematurely as Michaels held Hart in the Sharpshooter at the Molson Centre.',
            significance_order: 3,
          },
        ],
        matches: [
          {
            event_slug: 'survivor-series-1992',
            championship_slug: 'world-heavyweight-war-championship',
            winner_slug: 'bret-hart',
            match_order: 8,
            match_type: 'Singles',
            stipulation: 'WWF Championship Match',
            title_on_line: true,
            duration_minutes: 27,
            rating: 4.5,
            summary: 'Hart retained the championship via the Sharpshooter.',
            result_summary: 'Bret Hart defeated Shawn Michaels by submission',
            historical_significance: 'Inaugural PPV clash showcasing two future icons leading a new athletic standard.',
            participants: ['bret-hart', 'shawn-michaels'],
          },
          {
            event_slug: 'wrestlemania-xii-1996',
            championship_slug: 'world-heavyweight-war-championship',
            winner_slug: 'shawn-michaels',
            match_order: 9,
            match_type: '60-Minute Iron Man',
            stipulation: '60-Minute Iron Man Match (WWF Championship)',
            title_on_line: true,
            duration_minutes: 62,
            rating: 4.75,
            summary: 'After 60 scoreless minutes, Michaels won 1–0 in overtime via Sweet Chin Music.',
            result_summary: 'Shawn Michaels defeated Bret Hart (1–0 OT)',
            historical_significance: 'Iconic championship passing of the torch at Arrowhead Pond.',
            participants: ['shawn-michaels', 'bret-hart'],
          },
          {
            event_slug: 'survivor-series-1997',
            championship_slug: 'world-heavyweight-war-championship',
            winner_slug: 'shawn-michaels',
            match_order: 10,
            match_type: 'Singles',
            stipulation: 'WWF Championship Match (Montreal)',
            title_on_line: true,
            duration_minutes: 12,
            rating: 4.0,
            summary: 'Vince McMahon ordered the referee to ring the bell as Michaels applied the Sharpshooter.',
            result_summary: 'Shawn Michaels awarded the WWF Championship',
            historical_significance: 'Most controversial finish in professional wrestling history.',
            participants: ['shawn-michaels', 'bret-hart'],
          },
        ],
      },
      {
        slug: 'triple-h-vs-the-rock',
        title: 'Triple H vs. The Rock',
        subtitle: '1998 Intercontinental Faction War (DX vs. Nation)',
        rivalry_period: '1998',
        start_year: 1998,
        end_year: 1998,
        start_date: '1998-07-26',
        end_date: '1998-08-30',
        era_id: eraMap['attitude-warfare'],
        status: 'Classic',
        intensity_rating: 9,
        featured: true,
        banner_image_url: '/images/events/backlash-2000.svg',
        summary:
          'D-Generation X and The Nation of Domination collided at the highest mid-card velocity of 1998, culminating in a Madison Square Garden Ladder Match for the Intercontinental Championship.',
        historical_background:
          'As Austin and Undertaker battled in the world title picture in summer 1998, rising faction leaders Triple H and The Rock seized control of the Intercontinental division.',
        how_it_started:
          'Throughout summer 1998, D-Generation X and The Nation engaged in weekly faction ambushes and parodies over Intercontinental supremacy.',
        reason_behind_rivalry:
          'Proof of which young faction general would capture the prestigious workhorse title and ascend next toward WrestleMania main events.',
        important_confrontations:
          'The 30-minute Two-out-of-Three Falls time-limit draw at Fully Loaded and the bruising SummerSlam 1998 Ladder war at Madison Square Garden.',
        championship_implications:
          'Triple H dethroned The Rock at SummerSlam 1998 to begin his second Intercontinental Championship reign.',
        turning_points:
          'The Rock and Triple H trading falls until the clock hit 30:00 at Fully Loaded, making a Ladder Match at MSG unavoidable.',
        how_it_ended:
          'Triple H climbed the ladder inside Madison Square Garden after Chyna delivered a low blow to The Rock, closing Chapter I before their 2000 World Championship war.',
        outcome:
          'Triple H captured the Intercontinental belt at SummerSlam 1998, while both men vaulted into perennial World Title contention.',
        legacy_impact:
          'Widely credited as one of the greatest Intercontinental Championship feuds of the Attitude Era.',
        source_references:
          'Wikipedia: Fully Loaded: In Your House & SummerSlam (1998); Cagematch.net match histories',
        participants: [
          { slug: 'triple-h', side: 'A', role_label: 'D-Generation X Leader' },
          { slug: 'the-rock', side: 'B', role_label: 'Nation of Domination Leader' },
        ],
        moments: [
          {
            event_slug: 'fully-loaded-1998',
            moment_date: '1998-07-26',
            title: '30-Minute Two-out-of-Three Falls Draw',
            description: 'Tied 1–1 as time expired seconds after Triple H struck a Pedigree in Fresno.',
            significance_order: 1,
          },
          {
            event_slug: 'summerslam-1998',
            moment_date: '1998-08-30',
            title: 'Madison Square Garden Ladder Triumph',
            description: 'Triple H unhooked the Intercontinental Championship high above the MSG ring.',
            significance_order: 2,
          },
        ],
        matches: [
          {
            event_slug: 'fully-loaded-1998',
            championship_slug: 'intercontinental-legacy-championship',
            winner_slug: null,
            match_order: 7,
            match_type: '2-out-of-3 Falls',
            stipulation: '30-Minute Best Two-out-of-Three Falls (IC Title)',
            title_on_line: true,
            duration_minutes: 30,
            rating: 4.25,
            summary: 'The Rock won fall 1, Triple H took fall 2, and the 30-minute bell rang before a fall 3 pin.',
            result_summary: 'Time-Limit Draw (The Rock retained IC Title)',
            historical_significance: 'Proved both young leaders could sustain a classic 30-minute championship pace.',
            participants: ['triple-h', 'the-rock'],
          },
          {
            event_slug: 'summerslam-1998',
            championship_slug: 'intercontinental-legacy-championship',
            winner_slug: 'triple-h',
            match_order: 8,
            match_type: 'Ladder Match',
            stipulation: 'Intercontinental Championship Ladder Match',
            title_on_line: true,
            duration_minutes: 26,
            rating: 4.75,
            summary: 'Triple H retrieved the Intercontinental belt at Madison Square Garden after Chyna intervened.',
            result_summary: 'Triple H defeated The Rock to win the Intercontinental Championship',
            historical_significance: 'Landmark MSG Ladder Match that launched both men toward the World Title.',
            participants: ['triple-h', 'the-rock'],
          },
        ],
      },
      {
        slug: 'stone-cold-steve-austin-vs-bret-hart',
        title: 'Stone Cold Steve Austin vs. Bret Hart',
        subtitle: 'The Submission War That Birthed an Anti-Hero',
        rivalry_period: '1996–1997',
        start_year: 1996,
        end_year: 1997,
        start_date: '1996-11-17',
        end_date: '1997-04-20',
        era_id: eraMap['attitude-warfare'],
        status: 'Classic',
        intensity_rating: 10,
        featured: false,
        banner_image_url: '/images/events/steel-cage-1998.svg',
        summary:
          'A fiercely physical contrast between Austin’s brash anti-authority brawling and Bret Hart’s revered technical code, culminating in WrestleMania 13’s immortal double turn.',
        historical_background:
          'Following his King of the Ring 1996 triumph, Austin openly taunted an absent Bret Hart week after week until The Hitman returned in late 1996.',
        how_it_started:
          'Austin challenged Bret Hart directly on Monday night television during Hart’s hiatus, forcing a #1 Contender confrontation at Survivor Series 1996.',
        reason_behind_rivalry:
          'Bret Hart viewed Austin as disrespectful to the sport’s craftsmanship, while Austin despised Hart’s reverence for tradition and corporate praise.',
        important_confrontations:
          'Survivor Series 1996 MSG classic, Royal Rumble 1997 elimination controversy, WrestleMania 13 Submission Match, and In Your House: Revenge of the Taker.',
        championship_implications:
          'Directly shaped #1 Contendership for the WWF Championship at Survivor Series 1996 and In Your House: Final Four.',
        turning_points:
          'At WrestleMania 13 in Chicago, Austin refused to tap while bleeding profusely in the Sharpshooter—passing out to massive cheers while an enraged Hart turned heel.',
        how_it_ended:
          'In Your House 14: Revenge of the Taker (Apr 20, 1997) saw Austin win via disqualification when the reunited Hart Foundation intervened, shifting both men into larger faction conflicts.',
        outcome:
          'Bret Hart won at Survivor Series 1996 and WrestleMania 13; Austin took the Revenge of the Taker rematch by disqualification and became wrestling’s defining star.',
        legacy_impact:
          'WrestleMania 13 remains the textbook example of a seamless double turn and physical storytelling.',
        source_references:
          'Wikipedia: Bret Hart–Stone Cold Steve Austin rivalry & WrestleMania 13; Cagematch.net (Survivor Series 1996, WrestleMania 13, Revenge of the Taker)',
        participants: [
          { slug: 'stone-cold-steve-austin', side: 'A', role_label: 'Rising Anti-Hero' },
          { slug: 'bret-hart', side: 'B', role_label: 'Technical Purist' },
        ],
        moments: [
          {
            event_slug: 'survivor-series-1996',
            moment_date: '1996-11-17',
            title: 'Madison Square Garden #1 Contender Clinic',
            description: 'Bret Hart countered a sleeper hold to pin Austin cleanly in his comeback bout.',
            significance_order: 1,
          },
          {
            event_slug: 'wrestlemania-13',
            moment_date: '1997-03-23',
            title: 'The WrestleMania 13 Double Turn',
            description: 'Austin bled and passed out inside the Sharpshooter as Ken Shamrock stopped the bout.',
            significance_order: 2,
          },
          {
            event_slug: 'iyh-revenge-of-the-taker-1997',
            moment_date: '1997-04-20',
            title: 'Rochester DQ Rematch',
            description: 'Hart Foundation interference handed Austin the victory as Hart pivoted into full faction warfare.',
            significance_order: 3,
          },
        ],
        matches: [
          {
            event_slug: 'survivor-series-1996',
            championship_slug: null,
            winner_slug: 'bret-hart',
            match_order: 7,
            match_type: 'Singles',
            stipulation: '#1 Contender Singles Match',
            title_on_line: false,
            duration_minutes: 29,
            rating: 4.5,
            summary: 'Hart reversed Austin’s sleeper hold into a pinning predicament for three.',
            result_summary: 'Bret Hart defeated Stone Cold Steve Austin by pinfall',
            historical_significance: 'Set the gritty, realistic in-ring benchmark for the Austin/Hart saga.',
            participants: ['bret-hart', 'stone-cold-steve-austin'],
          },
          {
            event_slug: 'wrestlemania-13',
            championship_slug: null,
            winner_slug: 'bret-hart',
            match_order: 7,
            match_type: 'Submission Match',
            stipulation: 'No Disqualification Submission Match (Ken Shamrock Special Referee)',
            title_on_line: false,
            duration_minutes: 22,
            rating: 5.0,
            summary: 'Austin never submitted, passing out from blood loss in the Sharpshooter.',
            result_summary: 'Bret Hart defeated Stone Cold Steve Austin via referee stoppage',
            historical_significance: 'Monumental double turn widely considered one of the greatest matches of all time.',
            participants: ['bret-hart', 'stone-cold-steve-austin'],
          },
          {
            event_slug: 'iyh-revenge-of-the-taker-1997',
            championship_slug: null,
            winner_slug: 'stone-cold-steve-austin',
            match_order: 8,
            match_type: 'Singles',
            stipulation: 'WrestleMania Rematch',
            title_on_line: false,
            duration_minutes: 21,
            rating: 4.0,
            summary: 'Hart Foundation interfered after Hart locked Austin’s knee in the ring post figure-four.',
            result_summary: 'Stone Cold Steve Austin won via disqualification',
            historical_significance: 'Final singles PPV match between Austin and Hart.',
            participants: ['stone-cold-steve-austin', 'bret-hart'],
          },
        ],
      },
      {
        slug: 'the-undertaker-vs-shawn-michaels',
        title: 'The Undertaker vs. Shawn Michaels',
        subtitle: 'Hell in a Cell to Streak vs. Career',
        rivalry_period: '1997–2010',
        start_year: 1997,
        end_year: 2010,
        start_date: '1997-10-05',
        end_date: '2010-03-28',
        era_id: eraMap['ruthless-iron-era'],
        status: 'Classic',
        intensity_rating: 10,
        featured: false,
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        summary:
          'A two-act masterpiece spanning the birth of Hell in a Cell in 1997 and arguably the greatest back-to-back WrestleMania saga in 2009–2010.',
        historical_background:
          'Having collided at SummerSlam 1997 when Michaels inadvertently hit Undertaker with a steel chair, both icons clashed first for survival inside steel and over a decade later for WrestleMania immortality.',
        how_it_started:
          'A controversial finish at Ground Zero: In Your House forced the debut of the Hell in a Cell structure at Badd Blood 1997.',
        reason_behind_rivalry:
          'Initially a war over Michaels’ title reign and DX defiance (1997–98); reborn in 2009–2010 as Michaels’ obsession with conquering The Streak.',
        important_confrontations:
          'The inaugural Hell in a Cell (Oct 1997), Royal Rumble 1998 Casket Match, WrestleMania 25 Houston masterpiece, and WrestleMania XXVI Streak vs. Career farewell.',
        championship_implications:
          'Michaels retained the WWF Championship in the 1998 Casket Match, though no belt was required in 2009–2010 to captivate 72,000+ fans.',
        turning_points:
          'Kane interfering in 1997/98; Michaels narrowly falling short at WrestleMania 25 and costing Undertaker the World Heavyweight Title at Elimination Chamber 2010 to force a rematch.',
        how_it_ended:
          'At WrestleMania XXVI (March 28, 2010), The Undertaker hit a jumping Tombstone Piledriver to defeat Michaels, ending Michaels’ full-time wrestling career.',
        outcome:
          'Michaels won their first two brutal 1997–98 stipulations via interference, while The Undertaker defeated Michaels cleanly at back-to-back WrestleManias.',
        legacy_impact:
          'Produced the blueprint for Hell in a Cell and two of the highest-praised WrestleMania encounters in modern history.',
        source_references:
          'Wikipedia: Badd Blood (1997), Royal Rumble (1998), WrestleMania 25 & XXVI; Cagematch.net',
        participants: [
          { slug: 'the-undertaker', side: 'A', role_label: 'Lord of Darkness' },
          { slug: 'shawn-michaels', side: 'B', role_label: 'Mr. WrestleMania' },
        ],
        moments: [
          {
            event_slug: 'badd-blood-iyh-1997',
            moment_date: '1997-10-05',
            title: 'First-Ever Hell in a Cell',
            description: 'Michaels crawled over a fallen Undertaker after Kane’s shocking arrival.',
            significance_order: 1,
          },
          {
            event_slug: 'royal-rumble-1998',
            moment_date: '1998-01-18',
            title: 'San Jose Casket Match Inferno',
            description: 'Michaels won via heavy interference, suffering a severe back injury on the casket edge.',
            significance_order: 2,
          },
          {
            event_slug: 'wrestlemania-25-2009',
            moment_date: '2009-04-05',
            title: 'Light vs. Dark at Reliant Stadium',
            description: 'Undertaker countered a moonsault into a Tombstone in a 30-minute classic.',
            significance_order: 3,
          },
          {
            event_slug: 'wrestlemania-xxvi-2010',
            moment_date: '2010-03-28',
            title: 'Streak vs. Career Finale',
            description: 'Michaels stood defiant before falling to a leaping Tombstone Piledriver in Glendale.',
            significance_order: 4,
          },
        ],
        matches: [
          {
            event_slug: 'badd-blood-iyh-1997',
            championship_slug: null,
            winner_slug: 'shawn-michaels',
            match_order: 9,
            match_type: 'Hell in a Cell',
            stipulation: 'First-Ever Hell in a Cell (#1 Contender Match)',
            title_on_line: false,
            duration_minutes: 30,
            rating: 5.0,
            summary: 'Michaels pinned Undertaker after Kane debuted and struck a Tombstone.',
            result_summary: 'Shawn Michaels defeated The Undertaker',
            historical_significance: 'Inaugural Hell in a Cell match.',
            participants: ['shawn-michaels', 'the-undertaker'],
          },
          {
            event_slug: 'royal-rumble-1998',
            championship_slug: 'world-heavyweight-war-championship',
            winner_slug: 'shawn-michaels',
            match_order: 9,
            match_type: 'Casket Match',
            stipulation: 'Casket Match for the WWF Championship',
            title_on_line: true,
            duration_minutes: 20,
            rating: 4.0,
            summary: 'Kane locked Undertaker inside the casket, allowing Michaels to retain.',
            result_summary: 'Shawn Michaels defeated The Undertaker to retain',
            historical_significance: 'Sideline Shawn Michaels for four years following a back drop onto the casket.',
            participants: ['shawn-michaels', 'the-undertaker'],
          },
          {
            event_slug: 'wrestlemania-25-2009',
            championship_slug: null,
            winner_slug: 'the-undertaker',
            match_order: 7,
            match_type: 'Singles',
            stipulation: 'Standard Singles Match',
            title_on_line: false,
            duration_minutes: 31,
            rating: 5.0,
            summary: 'Undertaker kicked out of Sweet Chin Music and hit a decisive Tombstone at Reliant Stadium.',
            result_summary: 'The Undertaker defeated Shawn Michaels (17–0)',
            historical_significance: 'Universally acclaimed as an all-time WrestleMania epic.',
            participants: ['the-undertaker', 'shawn-michaels'],
          },
          {
            event_slug: 'wrestlemania-xxvi-2010',
            championship_slug: null,
            winner_slug: 'the-undertaker',
            match_order: 9,
            match_type: 'No Disqualification',
            stipulation: 'Streak vs. Career No Disqualification Match',
            title_on_line: false,
            duration_minutes: 24,
            rating: 4.75,
            summary: 'Undertaker pinned Michaels after a leaping Tombstone to reach 18–0 and retire HBK.',
            result_summary: 'The Undertaker defeated Shawn Michaels (18–0)',
            historical_significance: 'Ended Shawn Michaels’ full-time career in the WrestleMania main event.',
            participants: ['the-undertaker', 'shawn-michaels'],
          },
        ],
      },
      {
        slug: 'triple-h-vs-shawn-michaels',
        title: 'Triple H vs. Shawn Michaels',
        subtitle: 'Best Friends Divided by Envy and Steel',
        rivalry_period: '2002–2004',
        start_year: 2002,
        end_year: 2004,
        start_date: '2002-07-22',
        end_date: '2004-06-13',
        era_id: eraMap['ruthless-iron-era'],
        status: 'Classic',
        intensity_rating: 10,
        featured: false,
        banner_image_url: '/images/events/backlash-2000.svg',
        summary:
          'Former D-Generation X partners tore each other apart across two brutal years featuring an Unsanctioned Street Fight, Three Stages of Hell, Last Man Standing, and a 47-minute Hell in a Cell war.',
        historical_background:
          'When Shawn Michaels cleared medically to return in 2002, Triple H feigned a DX reunion before turning viciously on his closest friend out of competitive jealousy.',
        how_it_started:
          'On July 22, 2002, Triple H hit Michaels with a Pedigree mid-reunion—and subsequently smashed Michaels face-first through a car window in the parking lot.',
        reason_behind_rivalry:
          'Triple H wanted to prove he had surpassed his mentor, while Michaels sought redemption and World Heavyweight Championship validation.',
        important_confrontations:
          'SummerSlam 2002 Street Fight, Survivor Series 2002 Elimination Chamber, Armageddon Three Stages of Hell, Royal Rumble 2004 Last Man Standing, and Bad Blood 2004 Hell in a Cell.',
        championship_implications:
          'Michaels pinned Triple H in the first-ever Elimination Chamber (Nov 2002) for the World Heavyweight Championship before Triple H reclaimed it one month later.',
        turning_points:
          'Michaels miraculously walking out victorious at SummerSlam 2002 only to absorb a post-match sledgehammer attack to his surgically repaired back.',
        how_it_ended:
          'Triple H outlasted Michaels inside Hell in a Cell at Bad Blood 2004 in Columbus after a marathon 47-minute battle.',
        outcome:
          'Michaels shocked the world at SummerSlam 2002 and Survivor Series 2002; Triple H won Armageddon 2002 and the definitive Hell in a Cell finale at Bad Blood 2004.',
        legacy_impact:
          'Widely celebrated as the premier emotional feud of the Ruthless Aggression Era.',
        source_references:
          'Wikipedia: Triple H vs. Shawn Michaels (SummerSlam 2002, Armageddon 2002, Royal Rumble 2004, Bad Blood 2004); Cagematch.net',
        participants: [
          { slug: 'triple-h', side: 'A', role_label: 'The Game' },
          { slug: 'shawn-michaels', side: 'B', role_label: 'The Showstopper' },
        ],
        moments: [
          {
            event_slug: 'summerslam-2002',
            moment_date: '2002-08-25',
            title: 'Unsanctioned Comeback Victory',
            description: 'Michaels won in Nassau Coliseum before suffering a sledgehammer assault afterward.',
            significance_order: 1,
          },
          {
            event_slug: 'armageddon-2002',
            moment_date: '2002-12-15',
            title: 'Three Stages of Hell Title Switch',
            description: 'Triple H won Cage and Ladder falls to reclaim the World Heavyweight Championship.',
            significance_order: 2,
          },
          {
            event_slug: 'royal-rumble-2004',
            moment_date: '2004-01-25',
            title: 'Double-Down Last Man Standing Draw',
            description: 'Neither man could beat the 10-count in Philadelphia after a desperate Sweet Chin Music.',
            significance_order: 3,
          },
          {
            event_slug: 'bad-blood-2004',
            moment_date: '2004-06-13',
            title: '47-Minute Hell in a Cell Finale',
            description: 'Triple H delivered two Pedigrees to close their two-year blood feud in Columbus.',
            significance_order: 4,
          },
        ],
        matches: [
          {
            event_slug: 'summerslam-2002',
            championship_slug: null,
            winner_slug: 'shawn-michaels',
            match_order: 7,
            match_type: 'Unsanctioned Street Fight',
            stipulation: 'Unsanctioned Street Fight',
            title_on_line: false,
            duration_minutes: 28,
            rating: 4.75,
            summary: 'Michaels reversed a Pedigree attempt into a sudden jackknife pinfall.',
            result_summary: 'Shawn Michaels defeated Triple H by pinfall',
            historical_significance: 'Remarkable in-ring comeback after four years away.',
            participants: ['shawn-michaels', 'triple-h'],
          },
          {
            event_slug: 'armageddon-2002',
            championship_slug: 'world-heavyweight-war-championship',
            winner_slug: 'triple-h',
            match_order: 9,
            match_type: 'Three Stages of Hell',
            stipulation: 'Three Stages of Hell (Street Fight / Steel Cage / Ladder)',
            title_on_line: true,
            duration_minutes: 39,
            rating: 4.5,
            summary: 'Michaels took the Street Fight, Triple H claimed the Steel Cage and pushed Michaels off the ladder in Fall 3.',
            result_summary: 'Triple H defeated Shawn Michaels (2–1)',
            historical_significance: 'Returned the World Heavyweight Championship to Triple H in brutal fashion.',
            participants: ['triple-h', 'shawn-michaels'],
          },
          {
            event_slug: 'royal-rumble-2004',
            championship_slug: 'world-heavyweight-war-championship',
            winner_slug: null,
            match_order: 8,
            match_type: 'Last Man Standing',
            stipulation: 'Last Man Standing World Heavyweight Championship Match',
            title_on_line: true,
            duration_minutes: 23,
            rating: 4.25,
            summary: 'Michaels landed a last-gasp Sweet Chin Music and collapsed alongside Triple H as the referee reached ten.',
            result_summary: 'Draw (Both competitors failed to rise; Triple H retained)',
            historical_significance: 'Intensified championship hatred heading into spring 2004.',
            participants: ['triple-h', 'shawn-michaels'],
          },
          {
            event_slug: 'bad-blood-2004',
            championship_slug: null,
            winner_slug: 'triple-h',
            match_order: 9,
            match_type: 'Hell in a Cell',
            stipulation: 'Hell in a Cell Match',
            title_on_line: false,
            duration_minutes: 47,
            rating: 4.5,
            summary: 'After exhausting blood loss, Triple H pinned Michaels after a second Pedigree.',
            result_summary: 'Triple H defeated Shawn Michaels by pinfall',
            historical_significance: 'Longest Hell in a Cell bout of that era and definitive war conclusion.',
            participants: ['triple-h', 'shawn-michaels'],
          },
        ],
      },
      {
        slug: 'the-rock-vs-triple-h',
        title: 'The Rock vs. Triple H',
        subtitle: '2000 World Heavyweight Regime War',
        rivalry_period: '2000',
        start_year: 2000,
        end_year: 2000,
        start_date: '2000-04-02',
        end_date: '2000-08-27',
        era_id: eraMap['attitude-warfare'],
        status: 'Classic',
        intensity_rating: 10,
        featured: false,
        banner_image_url: '/images/events/backlash-2000.svg',
        summary:
          'With Stone Cold Steve Austin recovering from neck surgery, The Rock and Triple H carried the company through one of its highest-drawing calendar years over the WWF Championship.',
        historical_background:
          'After Triple H retained at WrestleMania 2000 via Vince McMahon’s betrayal against The Rock, The People’s Champion waged all-out war against the McMahon-Helmsley Faction.',
        how_it_started:
          'Following the WrestleMania 2000 Four-Way Elimination screwjob, The Rock demanded an immediate singles championship opportunity at Backlash.',
        reason_behind_rivalry:
          'Control of the WWF Championship and dismantling the McMahon-Helmsley Regime’s stranglehold over television.',
        important_confrontations:
          'Backlash 2000 featuring Stone Cold’s assist, Judgment Day 2000 60-Minute Iron Man Match, King of the Ring Six-Man Tag title battle, and SummerSlam 2000 Triple Threat.',
        championship_implications:
          'Three WWF Championship changes occurred between April and June 2000 across Backlash, Judgment Day, and King of the Ring.',
        turning_points:
          'Austin flattening Triple H with a steel chair at Backlash; The Undertaker returning on a motorcycle in the closing seconds of Judgment Day 2000.',
        how_it_ended:
          'The Rock pinned Triple H in a Triple Threat match (also involving Kurt Angle) at SummerSlam 2000 in Raleigh to close their year-long World Title rivalry.',
        outcome:
          'Triple H captured the 60-Minute Iron Man Match (6–5), while The Rock won Backlash, King of the Ring, and SummerSlam 2000 to hold the championship decisively.',
        legacy_impact:
          'Elevated both icons to unanimous Hall of Fame caliber and anchored 2000’s historic pay-per-view business.',
        source_references:
          'Wikipedia: Backlash (2000), Judgment Day (2000), King of the Ring (2000), SummerSlam (2000); Cagematch.net',
        participants: [
          { slug: 'the-rock', side: 'A', role_label: 'WWF Champion' },
          { slug: 'triple-h', side: 'B', role_label: 'Regime Figurehead' },
        ],
        moments: [
          {
            event_slug: 'backlash-2000',
            moment_date: '2000-04-30',
            title: 'Backlash Title Triumph in Washington, D.C.',
            description: 'With Austin taking out the McMahon-Helmsley guard, The Rock hit a Spinebuster and People’s Elbow for gold.',
            significance_order: 1,
          },
          {
            event_slug: 'judgment-day-2000',
            moment_date: '2000-05-21',
            title: '60-Minute Iron Man Controversy',
            description: 'Triple H won 6–5 by disqualification in the waning seconds as Undertaker returned.',
            significance_order: 2,
          },
          {
            event_slug: 'king-of-the-ring-2000',
            moment_date: '2000-06-25',
            title: 'Boston Six-Man Title Victory',
            description: 'The Rock scored the winning pinfall to regain the WWF Championship from Triple H.',
            significance_order: 3,
          },
          {
            event_slug: 'summerslam-2000',
            moment_date: '2000-08-27',
            title: 'Raleigh Triple Threat Retention',
            description: 'The Rock pinned Triple H at SummerSlam 2000 despite an earlier Angle concussion spot.',
            significance_order: 4,
          },
        ],
        matches: [
          {
            event_slug: 'backlash-2000',
            championship_slug: 'world-heavyweight-war-championship',
            winner_slug: 'the-rock',
            match_order: 10,
            match_type: 'Singles',
            stipulation: 'WWF Championship Match (Shane McMahon Special Referee)',
            title_on_line: true,
            duration_minutes: 19,
            rating: 4.5,
            summary: 'Following Austin’s steel chair intervention and Earl Hebner counting the fall, The Rock pinned Triple H.',
            result_summary: 'The Rock defeated Triple H to win the WWF Championship',
            historical_significance: 'Payoff championship triumph following WrestleMania 2000.',
            participants: ['the-rock', 'triple-h'],
          },
          {
            event_slug: 'judgment-day-2000',
            championship_slug: 'world-heavyweight-war-championship',
            winner_slug: 'triple-h',
            match_order: 9,
            match_type: '60-Minute Iron Man',
            stipulation: '60-Minute Iron Man Match (Shawn Michaels Guest Referee)',
            title_on_line: true,
            duration_minutes: 60,
            rating: 4.75,
            summary: 'Tied 5–5 late, Undertaker attacked Triple H causing a DQ with seconds left, giving Triple H the 6–5 win.',
            result_summary: 'Triple H defeated The Rock (6–5) to win the WWF Championship',
            historical_significance: 'Showcased peak Attitude Era main-event drama plus Undertaker’s return.',
            participants: ['triple-h', 'the-rock'],
          },
          {
            event_slug: 'king-of-the-ring-2000',
            championship_slug: 'world-heavyweight-war-championship',
            winner_slug: 'the-rock',
            match_order: 8,
            match_type: 'Six-Man Tag Team',
            stipulation: 'Six-Man Tag Championship Rules (Pin Wins WWF Title)',
            title_on_line: true,
            duration_minutes: 18,
            rating: 3.75,
            summary: 'The Rock pinned Vince McMahon while teamed with Undertaker & Kane to recapture the title.',
            result_summary: 'The Rock & Brothers of Destruction def. Triple H & McMahons (Rock wins title)',
            historical_significance: 'Regained the WWF Championship for The Rock during Summer 2000.',
            participants: ['the-rock', 'triple-h', 'the-undertaker', 'kane'],
          },
          {
            event_slug: 'summerslam-2000',
            championship_slug: 'world-heavyweight-war-championship',
            winner_slug: 'the-rock',
            match_order: 9,
            match_type: 'Triple Threat',
            stipulation: 'Triple Threat WWF Championship Match (w/ Kurt Angle)',
            title_on_line: true,
            duration_minutes: 20,
            rating: 4.25,
            summary: 'The Rock pinned Triple H with the People’s Elbow after fighting off both challengers.',
            result_summary: 'The Rock defeated Triple H & Kurt Angle to retain',
            historical_significance: 'Closed out their 2000 pay-per-view world title rivalry.',
            participants: ['the-rock', 'triple-h'],
          },
        ],
      },
    ];

    const rivMap = {};
    for (const r of rivalriesData) {
      const res = await client.query(
        `INSERT INTO rivalries
          (slug, title, subtitle, rivalry_period, start_date, end_date, banner_image_url,
           era_id, start_year, end_year, status, intensity_rating, summary,
           historical_background, how_it_started, reason_behind_rivalry, important_confrontations,
           championship_implications, turning_points, how_it_ended, outcome, legacy_impact,
           featured, source_references, verification_status, is_published)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,'verified',TRUE)
         ON CONFLICT (slug) DO UPDATE SET
           title = EXCLUDED.title,
           subtitle = EXCLUDED.subtitle,
           rivalry_period = EXCLUDED.rivalry_period,
           start_date = EXCLUDED.start_date,
           end_date = EXCLUDED.end_date,
           banner_image_url = EXCLUDED.banner_image_url,
           era_id = EXCLUDED.era_id,
           start_year = EXCLUDED.start_year,
           end_year = EXCLUDED.end_year,
           status = EXCLUDED.status,
           intensity_rating = EXCLUDED.intensity_rating,
           summary = EXCLUDED.summary,
           historical_background = EXCLUDED.historical_background,
           how_it_started = EXCLUDED.how_it_started,
           reason_behind_rivalry = EXCLUDED.reason_behind_rivalry,
           important_confrontations = EXCLUDED.important_confrontations,
           championship_implications = EXCLUDED.championship_implications,
           turning_points = EXCLUDED.turning_points,
           how_it_ended = EXCLUDED.how_it_ended,
           outcome = EXCLUDED.outcome,
           legacy_impact = EXCLUDED.legacy_impact,
           featured = EXCLUDED.featured,
           source_references = EXCLUDED.source_references,
           verification_status = 'verified',
           is_published = TRUE,
           updated_at = CURRENT_TIMESTAMP
         RETURNING id, slug`,
        [
          r.slug, r.title, r.subtitle, r.rivalry_period, r.start_date, r.end_date,
          r.banner_image_url, r.era_id, r.start_year, r.end_year, r.status,
          r.intensity_rating, r.summary, r.historical_background, r.how_it_started,
          r.reason_behind_rivalry, r.important_confrontations, r.championship_implications,
          r.turning_points, r.how_it_ended, r.outcome, r.legacy_impact, r.featured, r.source_references,
        ]
      );
      const rivId = res.rows[0].id;
      rivMap[r.slug] = rivId;

      // Participants (idempotent upsert)
      for (const p of r.participants) {
        const sId = supMap[p.slug];
        if (!sId) continue;
        await client.query(
          `INSERT INTO rivalry_participants (rivalry_id, superstar_id, side, role_label)
           VALUES ($1,$2,$3,$4)
           ON CONFLICT (rivalry_id, superstar_id) DO UPDATE SET
             side = EXCLUDED.side,
             role_label = EXCLUDED.role_label`,
          [rivId, sId, p.side, p.role_label]
        );
      }

      // Remove stale template moments on this rivalry not in verified timeline
      const expectedMomentTitles = r.moments.map((m) => m.title);
      if (expectedMomentTitles.length > 0) {
        await client.query(
          `DELETE FROM rivalry_moments WHERE rivalry_id = $1 AND NOT (title = ANY($2::text[]))`,
          [rivId, expectedMomentTitles]
        );
      }

      // Timeline moments (idempotent by rivalry_id + title)
      for (const m of r.moments) {
        const evId = eventMap[m.event_slug] || null;
        const existingM = await client.query(
          `SELECT id FROM rivalry_moments WHERE rivalry_id = $1 AND title = $2 LIMIT 1`,
          [rivId, m.title]
        );
        if (existingM.rows.length > 0) {
          await client.query(
            `UPDATE rivalry_moments
             SET event_id = $1, moment_date = $2, description = $3, significance_order = $4
             WHERE id = $5`,
            [evId, m.moment_date, m.description, m.significance_order, existingM.rows[0].id]
          );
        } else {
          await client.query(
            `INSERT INTO rivalry_moments (rivalry_id, event_id, moment_date, title, description, significance_order)
             VALUES ($1,$2,$3,$4,$5,$6)`,
            [rivId, evId, m.moment_date, m.title, m.description, m.significance_order]
          );
        }
      }

      // Remove stale template matches on this rivalry whose event_id isn't in the verified match set (so Backlash/Judgment Day don't double-show across old & new split)
      const expectedEventIds = r.matches.map((m) => eventMap[m.event_slug]).filter(Boolean);
      if (expectedEventIds.length > 0) {
        await client.query(
          `DELETE FROM matches WHERE rivalry_id = $1 AND NOT (event_id = ANY($2::int[]))`,
          [rivId, expectedEventIds]
        );
      }

      // Upsert Matches cleanly by (event_id, rivalry_id, match_type)
      for (const m of r.matches) {
        const evId = eventMap[m.event_slug];
        if (!evId) continue;
        const chId = m.championship_slug ? champMap[m.championship_slug] || null : null;
        const wId = m.winner_slug ? supMap[m.winner_slug] || null : null;

        const existingMatch = await client.query(
          `SELECT id FROM matches WHERE event_id = $1 AND rivalry_id = $2 AND match_type = $3 LIMIT 1`,
          [evId, rivId, m.match_type]
        );

        let matchId;
        if (existingMatch.rows.length > 0) {
          matchId = existingMatch.rows[0].id;
          await client.query(
            `UPDATE matches SET
              championship_id = $1, match_order = $2, stipulation = $3, title_on_line = $4,
              duration_minutes = $5, rating = $6, summary = $7, result_summary = $8,
              historical_significance = $9, winner_id = $10, match_date = (SELECT event_date FROM events WHERE id = $11),
              source_references = $12, verification_status = 'verified', is_published = TRUE
             WHERE id = $13`,
            [
              chId, m.match_order, m.stipulation, m.title_on_line, m.duration_minutes,
              m.rating, m.summary, m.result_summary, m.historical_significance, wId, evId,
              r.source_references, matchId,
            ]
          );
        } else {
          const ins = await client.query(
            `INSERT INTO matches
              (event_id, rivalry_id, championship_id, match_order, match_type, stipulation, title_on_line,
               duration_minutes, rating, summary, result_summary, historical_significance, winner_id, match_date,
               source_references, verification_status, is_published)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,(SELECT event_date FROM events WHERE id = $1),$14,'verified',TRUE)
             RETURNING id`,
            [
              evId, rivId, chId, m.match_order, m.match_type, m.stipulation, m.title_on_line,
              m.duration_minutes, m.rating, m.summary, m.result_summary, m.historical_significance, wId,
              r.source_references,
            ]
          );
          matchId = ins.rows[0].id;
        }

        // Idempotent match_participants upsert
        for (let idx = 0; idx < m.participants.length; idx++) {
          const sId = supMap[m.participants[idx]];
          if (!sId) continue;
          await client.query(
            `INSERT INTO match_participants (match_id, superstar_id, team_number, is_winner)
             VALUES ($1,$2,$3,$4)
             ON CONFLICT (match_id, superstar_id) DO UPDATE SET
               team_number = EXCLUDED.team_number,
               is_winner = EXCLUDED.is_winner`,
            [matchId, sId, idx + 1, Boolean(wId && wId === sId)]
          );
        }
      }
    }

    // Also update King of the Ring 1998 Foley vs. Undertaker Hell in a Cell if rivalry 5 exists
    await client.query(
      `UPDATE rivalries
       SET source_references = 'Wikipedia: King of the Ring (1998); Cagematch.net Pittsburgh Hell in a Cell',
           verification_status = 'verified',
           is_published = TRUE
       WHERE slug = 'foley-vs-undertaker-cell-war'`
    );
    if (eventMap['king-of-the-ring-1998'] && supMap['the-undertaker'] && supMap['mick-foley']) {
      await client.query(
        `UPDATE matches
         SET match_type = 'Hell in a Cell',
             stipulation = 'Hell in a Cell Match',
             match_date = '1998-06-28',
             source_references = 'Wikipedia: King of the Ring (1998); Cagematch.net Pittsburgh',
             verification_status = 'verified',
             is_published = TRUE
         WHERE event_id = $1 AND winner_id = $2`,
        [eventMap['king-of-the-ring-1998'], supMap['the-undertaker']]
      );
      await client.query(
        `UPDATE matches
         SET match_type = 'First Blood',
             stipulation = 'First Blood WWF Championship Match',
             result_summary = 'Kane defeated Stone Cold Steve Austin in a First Blood Match to win the WWF Championship',
             match_date = '1998-06-28',
             source_references = 'Wikipedia: King of the Ring (1998); List of WWE Champions',
             verification_status = 'verified',
             is_published = TRUE
         WHERE event_id = $1 AND winner_id = $2`,
        [eventMap['king-of-the-ring-1998'], supMap['kane']]
      );
    }

    if (eventMap['wrestlemania-x-seven-2001'] && supMap['the-undertaker']) {
      await client.query(
        `UPDATE matches
         SET match_date = '2001-04-01',
             source_references = 'Wikipedia: WrestleMania X-Seven; Cagematch.net Reliant Astrodome',
             verification_status = 'verified',
             is_published = TRUE
         WHERE event_id = $1 AND winner_id = $2 AND rivalry_id IS NULL`,
        [eventMap['wrestlemania-x-seven-2001'], supMap['the-undertaker']]
      );
    }

    // Backfill source references on existing published editorial stories
    await client.query(`
      UPDATE stories
      SET source_references = CASE slug
        WHEN 'anatomy-of-rock-vs-austin-trilogy' THEN 'Wikipedia: Austin–Rock rivalry (WrestleMania XV, X-Seven, XIX)\nCagematch.net'
        WHEN 'night-steel-cage-changed-forever' THEN 'Wikipedia: King of the Ring (1998)\nCagematch.net Pittsburgh Hell in a Cell'
        WHEN 'intercontinental-ladder-golden-blueprint' THEN 'Wikipedia: SummerSlam (1998) & List of WWE Intercontinental Champions\nCagematch.net'
        WHEN 'sixty-minutes-in-anaheim-technical-art' THEN 'Wikipedia: WrestleMania XII & Bret Hart–Shawn Michaels rivalry\nCagematch.net'
        ELSE source_references
      END
      WHERE slug IN (
        'anatomy-of-rock-vs-austin-trilogy',
        'night-steel-cage-changed-forever',
        'intercontinental-ladder-golden-blueprint',
        'sixty-minutes-in-anaheim-technical-art'
      )
    `);

    // 7. Upsert Verified Championship Reigns (zero invented reigns)
    const verifiedReigns = [
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'bret-hart',
        reign_number: 1,
        won_date: '1992-10-12',
        lost_date: '1993-04-04',
        days_held: 174,
        won_at_event_name: 'WWF House Show (Saskatoon, SK)',
        lost_at_event_name: 'WrestleMania IX',
        notes: 'Submitted Ric Flair to the Sharpshooter to begin his first WWF Championship reign.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'bret-hart',
        reign_number: 3,
        won_date: '1995-11-19',
        lost_date: '1996-03-31',
        days_held: 133,
        won_at_event_name: 'Survivor Series (1995)',
        lost_at_event_name: 'WrestleMania XII',
        notes: 'Pinned Diesel in a No Disqualification match; later lost to Shawn Michaels in Iron Man overtime.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'shawn-michaels',
        reign_number: 1,
        won_date: '1996-03-31',
        lost_date: '1996-11-17',
        days_held: 231,
        won_at_event_name: 'WrestleMania XII',
        lost_at_event_name: 'Survivor Series (1996)',
        notes: 'Defeated Bret Hart 1–0 in sudden-death Iron Man overtime.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'bret-hart',
        reign_number: 5,
        won_date: '1997-08-03',
        lost_date: '1997-11-09',
        days_held: 98,
        won_at_event_name: 'SummerSlam (1997)',
        lost_at_event_name: 'Survivor Series (1997)',
        notes: 'Pinned The Undertaker at SummerSlam before losing in the Montreal Screwjob finish.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'shawn-michaels',
        reign_number: 3,
        won_date: '1997-11-09',
        lost_date: '1998-03-29',
        days_held: 140,
        won_at_event_name: 'Survivor Series (1997)',
        lost_at_event_name: 'WrestleMania XIV',
        notes: 'Won at Survivor Series in Montreal and dropped the title to Stone Cold Steve Austin at WrestleMania XIV.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'stone-cold-steve-austin',
        reign_number: 1,
        won_date: '1998-03-29',
        lost_date: '1998-06-28',
        days_held: 91,
        won_at_event_name: 'WrestleMania XIV',
        lost_at_event_name: 'King of the Ring (1998)',
        notes: 'Pinned Shawn Michaels to ignite the Austin Era.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'kane',
        reign_number: 1,
        won_date: '1998-06-28',
        lost_date: '1998-06-29',
        days_held: 1,
        won_at_event_name: 'King of the Ring (1998)',
        lost_at_event_name: 'Monday Night Raw (June 29, 1998)',
        notes: 'Defeated Stone Cold Steve Austin in a First Blood Match at Civic Arena.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'the-rock',
        reign_number: 1,
        won_date: '1998-11-15',
        lost_date: '1998-12-29',
        days_held: 44,
        won_at_event_name: 'Survivor Series (1998)',
        lost_at_event_name: 'Monday Night Raw (aired Jan 4, 1999)',
        notes: 'Won the Deadly Game tournament final over Mankind to capture his first WWF Championship.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'mick-foley',
        reign_number: 1,
        won_date: '1998-12-29',
        lost_date: '1999-01-24',
        days_held: 26,
        won_at_event_name: 'Monday Night Raw (taped Dec 29, 1998)',
        lost_at_event_name: 'Royal Rumble (1999)',
        notes: 'Won as Mankind with help from Stone Cold Steve Austin (aired January 4, 1999).',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'triple-h',
        reign_number: 1,
        won_date: '1999-08-23',
        lost_date: '1999-09-14',
        days_held: 22,
        won_at_event_name: 'Monday Night Raw (August 23, 1999)',
        lost_at_event_name: 'SmackDown (taped Sept 14, 1999)',
        notes: 'Pinned Mankind the night after SummerSlam 1999 to begin 14 World Championship reigns.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'the-rock',
        reign_number: 4,
        won_date: '2000-04-30',
        lost_date: '2000-05-21',
        days_held: 21,
        won_at_event_name: 'Backlash (2000)',
        lost_at_event_name: 'Judgment Day (2000)',
        notes: 'Defeated Triple H in Washington, D.C. with Stone Cold Steve Austin neutralizing interference.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'triple-h',
        reign_number: 4,
        won_date: '2000-05-21',
        lost_date: '2000-06-25',
        days_held: 35,
        won_at_event_name: 'Judgment Day (2000)',
        lost_at_event_name: 'King of the Ring (2000)',
        notes: 'Won the 60-Minute Iron Man Match 6–5 over The Rock.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'the-undertaker',
        reign_number: 1,
        won_date: '1991-11-27',
        lost_date: '1991-12-03',
        days_held: 6,
        won_at_event_name: 'Survivor Series (1991)',
        lost_at_event_name: 'This Tuesday in Texas (1991)',
        notes: 'Pinned Hulk Hogan in Detroit with a Tombstone Piledriver onto a steel chair.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'the-undertaker',
        reign_number: 4,
        won_date: '2002-05-19',
        lost_date: '2002-07-21',
        days_held: 63,
        won_at_event_name: 'Judgment Day (2002)',
        lost_at_event_name: 'Vengeance (2002)',
        notes: 'Defeated Hollywood Hulk Hogan for the Undisputed Championship.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'intercontinental-legacy-championship',
        superstar_slug: 'the-rock',
        reign_number: 2,
        won_date: '1997-12-08',
        lost_date: '1998-08-30',
        days_held: 265,
        won_at_event_name: 'Monday Night Raw (December 8, 1997)',
        lost_at_event_name: 'SummerSlam (1998)',
        notes: 'Awarded via forfeit by Austin before an acclaimed title defense run culminating at MSG.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Intercontinental Champions',
      },
      {
        championship_slug: 'intercontinental-legacy-championship',
        superstar_slug: 'triple-h',
        reign_number: 2,
        won_date: '1998-08-30',
        lost_date: '1998-10-09',
        days_held: 40,
        won_at_event_name: 'SummerSlam (1998)',
        lost_at_event_name: 'Vacated due to knee injury',
        notes: 'Defeated The Rock in a Madison Square Garden Ladder Match.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Intercontinental Champions',
      },
      {
        championship_slug: 'hardcore-iron-championship',
        superstar_slug: 'mick-foley',
        reign_number: 1,
        won_date: '1998-11-02',
        lost_date: '1998-11-30',
        days_held: 28,
        won_at_event_name: 'Monday Night Raw (November 2, 1998)',
        lost_at_event_name: 'Monday Night Raw (November 30, 1998)',
        notes: 'Named inaugural Hardcore Champion before dropping the title to Big Boss Man in a Ladder Match.',
        is_current: false,
        source_references: 'Wikipedia: WWE Hardcore Championship',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'ric-flair',
        reign_number: 1,
        won_date: '1992-01-19',
        lost_date: '1992-04-05',
        days_held: 77,
        won_at_event_name: 'Royal Rumble (1992)',
        lost_at_event_name: 'WrestleMania VIII',
        notes: 'Entered the 1992 Royal Rumble at #3 and eliminated Sid Justice to capture the vacant WWF Championship.',
        is_current: false,
        source_references: 'Wikipedia: Royal Rumble (1992) & List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'ric-flair',
        reign_number: 2,
        won_date: '1992-09-01',
        lost_date: '1992-10-12',
        days_held: 41,
        won_at_event_name: 'Prime Time Wrestling (taped Sept 1, 1992)',
        lost_at_event_name: 'WWF House Show (Saskatoon, SK)',
        notes: 'Defeated Randy Savage in Hershey, Pennsylvania before dropping the title to Bret Hart in Saskatoon.',
        is_current: false,
        source_references: 'Wikipedia: List of WWE Champions; Cagematch.net Hershey & Saskatoon logs',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'kurt-angle',
        reign_number: 1,
        won_date: '2000-10-22',
        lost_date: '2001-02-25',
        days_held: 126,
        won_at_event_name: 'No Mercy (2000)',
        lost_at_event_name: 'No Way Out (2001)',
        notes: 'Pinned The Rock in Albany in a No Disqualification match to capture his first WWF Championship inside his rookie year.',
        is_current: false,
        source_references: 'Wikipedia: No Mercy (2000) & List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'chris-jericho',
        reign_number: 1,
        won_date: '2001-12-09',
        lost_date: '2002-03-17',
        days_held: 98,
        won_at_event_name: 'Vengeance (2001)',
        lost_at_event_name: 'WrestleMania X8',
        notes: 'Defeated The Rock and Stone Cold Steve Austin on the same night in San Diego to become the first Undisputed WWF Champion.',
        is_current: false,
        source_references: 'Wikipedia: Vengeance (2001) & List of WWE Champions; Cagematch.net',
      },
      {
        championship_slug: 'world-heavyweight-war-championship',
        superstar_slug: 'edge',
        reign_number: 1,
        won_date: '2006-01-08',
        lost_date: '2006-01-29',
        days_held: 21,
        won_at_event_name: "New Year's Revolution (2006)",
        lost_at_event_name: 'Royal Rumble (2006)',
        notes: 'Executed the first-ever Money in the Bank cash-in after Elimination Chamber to defeat John Cena for the WWE Championship.',
        is_current: false,
        source_references: "Wikipedia: New Year's Revolution (2006) & List of WWE Champions",
      },
    ];

    for (const rg of verifiedReigns) {
      const cId = champMap[rg.championship_slug];
      const sId = supMap[rg.superstar_slug];
      if (!cId || !sId) continue;

      const existingRg = await client.query(
        `SELECT id FROM championship_reigns
         WHERE championship_id = $1 AND superstar_id = $2 AND won_date = $3 LIMIT 1`,
        [cId, sId, rg.won_date]
      );
      if (existingRg.rows.length > 0) {
        await client.query(
          `UPDATE championship_reigns SET
            reign_number = $1, lost_date = $2, days_held = $3, won_at_event_name = $4,
            lost_at_event_name = $5, notes = $6, is_current = $7,
            source_references = $8, verification_status = 'verified'
           WHERE id = $9`,
          [
            rg.reign_number, rg.lost_date, rg.days_held, rg.won_at_event_name,
            rg.lost_at_event_name, rg.notes, rg.is_current, rg.source_references,
            existingRg.rows[0].id,
          ]
        );
      } else {
        await client.query(
          `INSERT INTO championship_reigns
            (championship_id, superstar_id, reign_number, won_date, lost_date, days_held,
             won_at_event_name, lost_at_event_name, notes, is_current, source_references, verification_status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'verified')`,
          [
            cId, sId, rg.reign_number, rg.won_date, rg.lost_date, rg.days_held,
            rg.won_at_event_name, rg.lost_at_event_name, rg.notes, rg.is_current, rg.source_references,
          ]
        );
      }
    }

    // 8. Upsert Licensed & Permitted Media Assets (zero WWE / RAW copyrighted logos)
    const licensedMedia = [
      {
        title: 'Main Arena Hero Backdrop',
        alt_text: 'Original dark wrestling stadium lights SVG backdrop',
        public_url: '/images/arena-hero.svg',
        entity_type: 'general',
        is_licensed: true,
        license_notes: 'Original RAW IS WAR custom vector artwork (no copyrighted WWE/RAW logos)',
      },
      {
        title: 'Our History Turnbuckle & Belt Visual',
        alt_text: 'Original RAW IS WAR turnbuckle editorial illustration',
        public_url: '/images/our-history-arena.svg',
        entity_type: 'general',
        is_licensed: true,
        license_notes: 'Original RAW IS WAR editorial illustration',
      },
      {
        title: 'Astrodome Warfare Event Poster',
        alt_text: 'Original crimson & gold wrestling ring SVG poster',
        public_url: '/images/events/grand-spectacle-17.svg',
        entity_type: 'event',
        is_licensed: true,
        license_notes: 'Original RAW IS WAR event poster vector artwork',
      },
      {
        title: 'Rattler Storm Entrance Theme (Original)',
        alt_text: 'Synthesized royalty-free rock entrance audio',
        public_url: '/audio/rattler-storm.wav',
        entity_type: 'superstar',
        is_licensed: true,
        license_notes: 'Original royalty-free WAV audio',
      },
      {
        title: 'Dark Gong March Entrance Theme (Original)',
        alt_text: 'Synthesized royalty-free arena bell march',
        public_url: '/audio/dark-gong-march.wav',
        entity_type: 'superstar',
        is_licensed: true,
        license_notes: 'Original royalty-free WAV audio',
      },
      {
        title: 'Stone Cold Arena Entrance Theme',
        alt_text: 'Authorized Stone Cold entrance audio file',
        public_url: '/audio/stone-cold.aac',
        entity_type: 'superstar',
        is_licensed: true,
        license_notes: 'User-provided local Stone Cold audio track',
      },
    ];

    for (const m of licensedMedia) {
      const existsM = await client.query('SELECT id FROM media_records WHERE public_url = $1 LIMIT 1', [m.public_url]);
      if (existsM.rows.length > 0) {
        await client.query(
          `UPDATE media_records SET title = $1, alt_text = $2, entity_type = $3, is_licensed = $4, license_notes = $5 WHERE id = $6`,
          [m.title, m.alt_text, m.entity_type, m.is_licensed, m.license_notes, existsM.rows[0].id]
        );
      } else {
        await client.query(
          `INSERT INTO media_records (title, alt_text, file_name, mime_type, public_url, entity_type, is_licensed, license_notes)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
          [
            m.title,
            m.alt_text,
            m.public_url.split('/').pop(),
            m.public_url.endsWith('.wav')
              ? 'audio/wav'
              : m.public_url.endsWith('.aac')
              ? 'audio/aac'
              : m.public_url.endsWith('.mp3')
              ? 'audio/mpeg'
              : 'image/svg+xml',
            m.public_url,
            m.entity_type,
            m.is_licensed,
            m.license_notes,
          ]
        );
      }
    }

    // 9. Upsert Editorial Stories (published verified essays + one intentional draft/pending_verification essay)
    const storiesData = [
      {
        slug: 'why-wrestlemania-13-changed-everything',
        title: 'WrestleMania 13 & The Double Turn That Changed Wrestling',
        category: 'Historical Essay',
        excerpt: 'How Bret Hart and Stone Cold Steve Austin executed wrestling’s cleanest double turn on March 23, 1997 in Rosemont.',
        content:
          '<p>At WrestleMania 13 on March 23, 1997 inside Rosemont Horizon, Bret Hart and Stone Cold Steve Austin turned physical struggle into pure psychological theater. By refusing to surrender as blood poured across the canvas in the Sharpshooter, Austin instantly earned thunderous respect—while Bret Hart’s post-match rage alienated the crowd overnight.</p>',
        author: 'RAW IS WAR Editorial',
        read_time_minutes: 6,
        cover_image: '/images/stories/story-1.svg',
        featured: true,
        status: 'published',
        verification_status: 'verified',
        source_references: 'Wikipedia: WrestleMania 13\nCagematch.net Rosemont Horizon Event Log (1997-03-23)',
      },
      {
        slug: 'hell-in-a-cell-evolution-1997-to-2004',
        title: 'Inside the Cell: From St. Louis 1997 to Columbus 2004',
        category: 'Deep Dive',
        excerpt: 'Tracing the first-ever Hell in a Cell at Badd Blood 1997 through Pittsburgh 1998 and Triple H vs. Shawn Michaels at Bad Blood 2004.',
        content:
          '<p>Originally conceived to prevent outside interference between The Undertaker and Shawn Michaels on October 5, 1997 at Kiel Center, the 20-foot steel cell instantly became wrestling’s ultimate rivalry proving ground—delivering Kane’s arrival, Mankind’s roof plunge in Pittsburgh, and Triple H vs. Michaels’ 47-minute epic.</p>',
        author: 'RAW IS WAR Editorial',
        read_time_minutes: 7,
        cover_image: '/images/stories/story-2.svg',
        featured: true,
        status: 'published',
        verification_status: 'verified',
        source_references: 'Wikipedia: Badd Blood 1997, King of the Ring 1998, Bad Blood 2004\nCagematch.net',
      },
      {
        slug: 'incomplete-territory-win-loss-audit-draft',
        title: 'Territory Era House Show Boxscore Audit (Pending Verification)',
        category: 'Archival Note',
        excerpt: 'Ongoing archival review cross-checking 1978–1996 house show tallies across Stampede Wrestling, WCCW, USWA, and early territories.',
        content:
          '<p>Full match-by-match career win/loss totals prior to televised weekly databases require ongoing cross-verification across printed territory results before publication.</p>',
        author: 'RAW IS WAR Archive Audit',
        read_time_minutes: 4,
        cover_image: '/images/stories/story-3.svg',
        featured: false,
        status: 'draft',
        verification_status: 'pending_verification',
        source_references: 'Pending full archival territory microfiche & Cagematch cross-audit',
      },
    ];

    for (const st of storiesData) {
      await client.query(
        `INSERT INTO stories
          (slug, title, category, excerpt, content, author, read_time_minutes, cover_image, featured, status, source_references, verification_status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         ON CONFLICT (slug) DO UPDATE SET
           title = EXCLUDED.title,
           category = EXCLUDED.category,
           excerpt = EXCLUDED.excerpt,
           content = EXCLUDED.content,
           author = EXCLUDED.author,
           read_time_minutes = EXCLUDED.read_time_minutes,
           cover_image = EXCLUDED.cover_image,
           featured = EXCLUDED.featured,
           status = EXCLUDED.status,
           source_references = EXCLUDED.source_references,
           verification_status = EXCLUDED.verification_status`,
        [
          st.slug, st.title, st.category, st.excerpt, st.content, st.author,
          st.read_time_minutes, st.cover_image, st.featured, st.status,
          st.source_references, st.verification_status,
        ]
      );
    }

    await client.query('COMMIT');
    console.log('[seed:historical] Completed idempotent historical archive population.');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[seed:historical] Rolled back transaction due to error:', err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

if (require.main === module) {
  seedHistoricalArchive();
}

module.exports = { seedHistoricalArchive };
