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
        entrance_theme_title: 'The Rock Entrance Theme',
        entrance_theme_url: '/audio/male/the-rock.mp3',
        bio: 'Electrifying mic general and blockbuster main-eventer whose transformation from Rocky Maivia into The Rock forged an unforgettable championship legacy.',
        finisher: 'Rock Bottom',
        signature_moves: ["People's Elbow", 'Spinebuster', 'Sharpshooter'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#F59E0B',
        archetype: 'showman',
        image_url: '/images/wrestlers/male/the-rock.jpg',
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
        entrance_theme_title: 'Stone Cold Steve Austin Entrance Theme',
        entrance_theme_url: '/audio/male/stone-cold.aac',
        bio: 'The rebellious anti-hero who shattered the 1990s wrestling landscape with relentless intensity, razor-sharp promos, and the Stone Cold Stunner.',
        finisher: 'Stone Cold Stunner',
        signature_moves: ['Lou Thesz Press', 'Mudhole Stomp', 'Spinebuster'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#DC2626',
        archetype: 'brawler',
        image_url: '/images/wrestlers/male/stone-cold-steve-austin.jpg',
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
        entrance_theme_title: 'The Undertaker Entrance Theme',
        entrance_theme_url: '/audio/male/undertaker.mp3',
        bio: 'Wrestling’s most enduring dark icon, combining towering athleticism, psychological mystique, and unmatched longevity across three decades.',
        finisher: 'Tombstone Piledriver',
        signature_moves: ['Chokeslam', 'Last Ride', "Hell's Gate", 'Old School'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#6366F1',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/male/the-undertaker.jpg',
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
        entrance_theme_title: 'Kane Entrance Theme',
        entrance_theme_url: '/audio/male/kane.mp3',
        bio: 'Seven-foot powerhouse forged in Hell in a Cell pyrotechnics whose legendary feud and alliance with The Undertaker anchored two decades of championship competition.',
        finisher: 'Chokeslam / Tombstone Piledriver',
        signature_moves: ['Flying Clothesline', 'Sidewalk Slam', 'Uppercut'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#EF4444',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/male/kane.jpg',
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
        entrance_theme_title: 'Triple H Entrance Theme',
        entrance_theme_url: '/audio/male/triple-h.aac',
        bio: 'Methodical strategist, 14-time World Champion, and cornerstone architect of D-Generation X and the McMahon-Helmsley Era.',
        finisher: 'Pedigree',
        signature_moves: ['Spinebuster', 'High Knee Strike', 'Facebreaker Knee Smash'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#10B981',
        archetype: 'brawler',
        image_url: '/images/wrestlers/male/triple-h.svg',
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
        entrance_theme_title: 'Shawn Michaels Entrance Theme',
        entrance_theme_url: '/audio/male/shawn-micheals.mp3',
        bio: 'Widely acclaimed as the premier big-match performer of his era, elevating ladder bouts, Iron Man marathons, and emotional WrestleMania epics.',
        finisher: 'Sweet Chin Music',
        signature_moves: ['Flying Elbow Drop', 'Diving Moonsault', 'Teardrop Suplex'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#EC4899',
        archetype: 'showman',
        image_url: '/images/wrestlers/male/shawn-michaels.jpg',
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
        image_url: '/images/wrestlers/male/bret-hart.svg',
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
        image_url: '/images/wrestlers/male/mick-foley.svg',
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
        entrance_theme_title: 'Ric Flair Entrance Theme',
        entrance_theme_url: '/audio/male/ric-flair.mp3',
        bio: 'Sixteen-time World Champion whose unmistakable robes, Figure-Four Leglock, and unmatched sixty-minute endurance set the gold standard of wrestling royalty.',
        finisher: 'Figure-Four Leglock',
        signature_moves: ['Knife-Edge Chop', 'Knee Drop', 'Top-Rope Crossbody'],
        wins: 412,
        losses: 120,
        draws: 44,
        accent_color: '#D4AF37',
        archetype: 'showman',
        image_url: '/images/wrestlers/male/ric-flair.svg',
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
        entrance_theme_title: 'Kurt Angle Entrance Theme',
        entrance_theme_url: '/audio/male/kurt-angle.mp3',
        bio: '1996 Olympic Gold Medalist who mastered professional wrestling faster than anyone in history through unmatched mat intensity, suplexes, and the Ankle Lock.',
        finisher: 'Angle Slam / Ankle Lock',
        signature_moves: ['German Suplex Trio', 'Belly-to-Belly Overhead Suplex', 'Moonsault'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#2563EB',
        archetype: 'technician',
        image_url: '/images/wrestlers/male/kurt-angle.svg',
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
        entrance_theme_title: 'Chris Jericho Entrance Theme',
        entrance_theme_url: '/audio/male/chris-jericho.mp3',
        bio: 'Millennium countdown showstopper and master of constant reinvention who became the first-ever Undisputed Champion by defeating Rock and Austin in one night.',
        finisher: 'Walls of Jericho / Codebreaker',
        signature_moves: ['Lionsault', 'Enzuigiri', 'Springboard Dropkick'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#8B5CF6',
        archetype: 'showman',
        image_url: '/images/wrestlers/male/chris-jericho.svg',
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
        entrance_theme_title: 'Edge Entrance Theme',
        entrance_theme_url: '/audio/male/edge.mp3',
        bio: 'TLC innovator and ultimate opportunist who rose from tag-team classics into 11-time World Championship supremacy and a historic 2020 comeback.',
        finisher: 'Spear / Edgecution DDT',
        signature_moves: ['Edgecator', 'Impaler DDT', 'Crossbody from Ladder'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#E11D48',
        archetype: 'brawler',
        image_url: '/images/wrestlers/male/edge.svg',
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
        image_url: '/images/wrestlers/female/elena-valkyrie-vasquez.svg',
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
        image_url: '/images/wrestlers/male/koji-crimson-tempest-takahashi.svg',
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
        image_url: '/images/wrestlers/male/titus-colossus-okafor.svg',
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
        image_url: '/images/wrestlers/male/hector-el-relampago-cruz.svg',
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
        image_url: '/images/wrestlers/female/sloane-sovereign-blackwood.svg',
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
        image_url: '/images/wrestlers/male/rocco-steel-chain-moretti.svg',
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
      {
        slug: 'big-show',
        name: 'Big Show',
        full_name: 'Paul Donald Wight II',
        moniker: "The World's Largest Athlete",
        career_period: '1994–2024',
        height: '7\'0"',
        weight_lbs: 383,
        hometown: 'Tampa, Florida',
        nationality: 'American',
        wrestling_style: 'Super-Heavyweight Giant',
        alignment: 'Tweener',
        status: 'Legend',
        division: 'Heavyweight',
        era_id: eraMap['attitude-warfare'],
        debut_year: 1994,
        debut_date: '1994-12-03',
        last_match_date: '2023-11-15',
        early_career:
          'Played collegiate basketball at Wichita State University before training at the WCW Power Plant under Larry Sharpe and breaking into pro wrestling on December 3, 1994.',
        pro_debut:
          'Made his first documented ring match on December 3, 1994 before bursting onto WCW television in October 1995 as The Giant, defeating Hulk Hogan for the WCW World Heavyweight Championship.',
        career_highlights:
          'Became the only competitor in wrestling history to capture the WCW, WWF/WWE, ECW World, and World Heavyweight Championships, famed for breaking the ring with Brock Lesnar in 2003 and capturing Triple Crown and Grand Slam honors.',
        major_achievements:
          '2x WCW World Heavyweight Champion, 2x WWF/WWE Champion, 2x World Heavyweight Champion, 1x ECW World Champion, 1x Intercontinental Champion, 1x United States Champion, 11x Tag Team Champion.',
        retirement_status:
          'Transitioned into mentorship and occasional special-attraction appearances in AEW, with his most recent televised match being a Street Fight on AEW Dynamite on November 15, 2023.',
        entrance_theme_title: 'Big Show Entrance Theme',
        entrance_theme_url: '/audio/male/big-show.mp3',
        bio: 'Seven-foot super-heavyweight powerhouse and historic four-brand World Champion renowned for ring-shaking Chokeslams and knockout punches.',
        finisher: 'Chokeslam / WMD (KO Punch)',
        signature_moves: ['Colossal Clutch', 'Spear', 'Sidewalk Slam'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#DC2626',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/male/big-show.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        source_references:
          'Wikipedia: Big Show; Cagematch.net Paul Wight profile (1994-12-03 debut & 2023-11-15 Dynamite match); ProFightDB',
        milestones: [
          {
            milestone_date: '1994-12-03',
            title: 'Professional Wrestling Debut',
            description: 'Made his earliest verified in-ring appearance prior to joining WCW.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '1995-10-29',
            title: 'WCW World Title Debut at Halloween Havoc',
            description: 'Won the WCW World Heavyweight Championship against Hulk Hogan in Detroit.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2023-11-15',
            title: 'AEW Dynamite Street Fight Appearance',
            description: 'Competed alongside Chris Jericho, Kenny Omega, and Kota Ibushi in Ontario, California.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'booker-t',
        name: 'Booker T',
        full_name: 'Robert Booker Tio Huffman',
        moniker: '5-Time WCW Champion / King Booker',
        career_period: '1989–2023',
        height: '6\'3"',
        weight_lbs: 256,
        hometown: 'Houston, Texas',
        nationality: 'American',
        wrestling_style: 'Athletic Brawler / Kick Specialist',
        alignment: 'Face',
        status: 'Hall of Fame',
        division: 'Heavyweight',
        era_id: eraMap['ruthless-iron-era'],
        debut_year: 1989,
        debut_date: '1989-03-01',
        last_match_date: '2023-01-28',
        early_career:
          'Trained at Ivan Putski’s Houston wrestling school alongside his brother Stevie Ray before breaking out as Harlem Heat in WCW and winning ten WCW World Tag Team Championships.',
        pro_debut:
          'Made his documented debut as G.I. Bro on March 1, 1989 in Houston before forming one of WCW’s greatest tag dynasties.',
        career_highlights:
          'Captured the WCW World Heavyweight Championship five times, won the 2006 King of the Ring tournament, reigned as World Heavyweight Champion at The Great American Bash 2006, and earned two Hall of Fame inductions.',
        major_achievements:
          '5x WCW World Heavyweight Champion, 1x World Heavyweight Champion, 6x WCW Television Champion, 1x Intercontinental Champion, 11x WCW/WWF Tag Team Champion, 2006 King of the Ring, Two-Time Hall of Fame Inductee (2013 & 2019 Harlem Heat).',
        retirement_status:
          'Longtime WWE NXT broadcast commentator and promoter of Reality of Wrestling; appeared as entrant #21 in the 2023 Men’s Royal Rumble on January 28, 2023.',
        entrance_theme_title: 'Booker T Entrance Theme',
        entrance_theme_url: '/audio/male/booker-t.aac',
        bio: 'Houston icon and five-time WCW Champion celebrated for his explosive Scissor Kick, iconic Spinaroonie, and two-time Hall of Fame career.',
        finisher: 'Book End / Scissors Kick',
        signature_moves: ['Spinaroonie', 'Harlem Sidekick', 'Houston Hangover'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#D97706',
        archetype: 'showman',
        image_url: '/images/wrestlers/male/booker-t.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Booker T (wrestler); Cagematch.net Booker Huffman profile (1989-03-01 debut & Royal Rumble 2023-01-28)',
        milestones: [
          {
            milestone_date: '1989-03-01',
            title: 'Houston Independent Debut',
            description: 'First stepped into professional competition under Ivan Putski’s Texas banner.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2000-07-09',
            title: 'First WCW World Heavyweight Championship',
            description: 'Pinned Jeff Jarrett at Bash at the Beach 2000 for the first of five WCW World reigns.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2023-01-28',
            title: 'Royal Rumble Surprise Appearance',
            description: 'Entered the Men’s Royal Rumble in San Antonio as entrant #21 and hit a Spinaroonie.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'brock-lesnar',
        name: 'Brock Lesnar',
        full_name: 'Brock Edward Lesnar',
        moniker: 'The Beast Incarnate',
        career_period: '2000–2023',
        height: '6\'3"',
        weight_lbs: 286,
        hometown: 'Minneapolis, Minnesota',
        nationality: 'American / Canadian',
        wrestling_style: 'Dominant Amateur Powerhouse / MMA Striker',
        alignment: 'Tweener',
        status: 'Legend',
        division: 'Heavyweight',
        era_id: eraMap['ruthless-iron-era'],
        debut_year: 2000,
        debut_date: '2000-10-11',
        last_match_date: '2023-08-05',
        early_career:
          '2000 NCAA Division I Heavyweight Wrestling National Champion at the University of Minnesota who trained under Danny Davis and Shelton Benjamin in Ohio Valley Wrestling (OVW).',
        pro_debut:
          'Wrestled his OVW developmental debut on October 11, 2000 prior to winning King of the Ring and the Undisputed Championship within five months of his 2002 main-roster debut.',
        career_highlights:
          'Defeated The Rock at SummerSlam 2002 at age 25, captured the UFC Heavyweight Championship in mixed martial arts, snapped The Undertaker’s WrestleMania Streak at WrestleMania XXX, and authored Suplex City dominance across 10 combined World titles.',
        major_achievements:
          '7x WWE Champion, 3x Universal Champion (10 World Titles), 2x Royal Rumble Winner (2003, 2022), 2002 King of the Ring, 2019 Money in the Bank Winner, UFC Heavyweight Champion.',
        retirement_status:
          'Competed in his most recent televised main event at SummerSlam on August 5, 2023 against Cody Rhodes in Detroit.',
        entrance_theme_title: 'Brock Lesnar Entrance Theme',
        entrance_theme_url: '/audio/male/brock-lesner.aac',
        bio: 'Once-in-a-generation NCAA and UFC heavyweight force who conquered WrestleMania main events through relentless German suplexes and the F-5.',
        finisher: 'F-5 / Kimura Lock',
        signature_moves: ['German Suplex (Suplex City)', 'Overhead Belly-to-Belly', 'Triple Powerbomb'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#B91C1C',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/male/brock-lesnar.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Brock Lesnar; Cagematch.net OVW 2000-10-11 debut & SummerSlam 2023-08-05 match log',
        milestones: [
          {
            milestone_date: '2000-10-11',
            title: 'OVW Pro Wrestling Debut',
            description: 'Made his developmental ring debut after winning the 2000 NCAA Heavyweight title.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2002-08-25',
            title: 'Youngest Undisputed WWF/WWE Champion',
            description: 'Pinned The Rock at SummerSlam 2002 at age 25.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2014-04-06',
            title: 'WrestleMania XXX Streak Victory',
            description: 'Ended The Undertaker’s 21–0 WrestleMania Streak in New Orleans.',
            milestone_type: 'Career Milestone',
          },
          {
            milestone_date: '2023-08-05',
            title: 'SummerSlam Trilogy vs. Cody Rhodes',
            description: 'Fought Cody Rhodes at Ford Field in Detroit in his latest recorded bout.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'christian',
        name: 'Christian',
        full_name: 'William Jason Reso',
        moniker: 'Captain Charisma',
        career_period: '1995–Present',
        height: '6\'1"',
        weight_lbs: 215,
        hometown: 'Toronto, Ontario, Canada',
        nationality: 'Canadian',
        wrestling_style: 'Tactical All-Rounder / TLC Pioneer',
        alignment: 'Heel',
        status: 'Active',
        division: 'Heavyweight',
        era_id: eraMap['ruthless-iron-era'],
        debut_year: 1995,
        debut_date: '1995-06-09',
        last_match_date: null,
        early_career:
          'Trained at Sully’s Gym in Toronto alongside lifelong friend Edge before debuting as Christian Cage across Canadian independent promotions and Michinoku Pro.',
        pro_debut:
          'Made his documented pro wrestling debut as Christian Cage on June 9, 1995.',
        career_highlights:
          'Won seven WWF/WWE World Tag Team Championships alongside Edge in iconic Triangle Ladder & TLC classics, captured two World Heavyweight Championships, two ECW titles, two NWA World titles in TNA, and anchored AEW main events.',
        major_achievements:
          '2x World Heavyweight Champion, 2x ECW Champion, 2x NWA World Heavyweight Champion, 4x Intercontinental Champion, 9x WWE/World Tag Team Champion, 2x AEW TNT Champion.',
        retirement_status:
          'Returned from concussion-related inactivity in 2021 and remains an active main-event competitor in AEW.',
        entrance_theme_title: 'Christian Entrance Theme',
        entrance_theme_url: '/audio/male/christian.aac',
        bio: 'Canadian ring strategist and TLC pioneer who evolved from tag-team trailblazer into a decorated World Heavyweight and NWA World Champion.',
        finisher: 'Killswitch (Unprettier)',
        signature_moves: ['Frog Splash', 'Spear', 'Tornado DDT'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#2563EB',
        archetype: 'technician',
        image_url: '/images/wrestlers/male/christian.svg',
        banner_image_url: '/images/events/montreal-clash-1997.svg',
        featured: false,
        source_references:
          'Wikipedia: Christian Cage; Cagematch.net Jason Reso archive (1995-06-09 debut & active AEW log)',
        milestones: [
          {
            milestone_date: '1995-06-09',
            title: 'Canadian Debut as Christian Cage',
            description: 'Made his official in-ring debut after graduating from Sully’s Gym in Toronto.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2011-05-01',
            title: 'First World Heavyweight Championship',
            description: 'Defeated Alberto Del Rio in a Ladder Match at Extreme Rules 2011.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'daniel-bryan',
        name: 'Daniel Bryan',
        full_name: 'Bryan Lloyd Danielson',
        moniker: 'The American Dragon / Leader of the Yes! Movement',
        career_period: '1999–2024',
        height: '5\'10"',
        weight_lbs: 210,
        hometown: 'Aberdeen, Washington',
        nationality: 'American',
        wrestling_style: 'Technical Submission & Strike Master',
        alignment: 'Face',
        status: 'Retired',
        division: 'Heavyweight',
        era_id: eraMap['modern-global-era'],
        debut_year: 1999,
        debut_date: '1999-10-04',
        last_match_date: '2024-10-12',
        early_career:
          'Trained at the Texas Wrestling Academy under Shawn Michaels and Rudy Boy Gonzalez, gaining worldwide acclaim across Ring of Honor, Pro Wrestling NOAH, and NJPW as The American Dragon.',
        pro_debut:
          'Debuted professionally on October 4, 1999 in Texas before setting technical standards worldwide.',
        career_highlights:
          'Sparked the global Yes! Movement culminating in two unforgettable victories at WrestleMania XXX in New Orleans to capture the WWE World Heavyweight Championship, returned from medical retirement in 2018, and won the AEW World Championship at All In 2024.',
        major_achievements:
          '4x WWE Champion, 1x World Heavyweight Champion, 1x AEW World Champion, 1x ROH World Champion, 1x Intercontinental Champion, 1x United States Champion, 2011 Money in the Bank Winner, Grand Slam Champion.',
        retirement_status:
          'Stepped away from full-time competition following his AEW World Championship match against Jon Moxley at WrestleDream on October 12, 2024.',
        entrance_theme_title: 'Daniel Bryan Entrance Theme',
        entrance_theme_url: '/audio/male/daniel-bryan.aac',
        bio: 'Technical wrestling perfectionist whose relentless strikes, LeBell Lock submissions, and WrestleMania XXX triumph created an unforgettable underdog movement.',
        finisher: 'Busaiku Knee / LeBell Lock',
        signature_moves: ['Yes! Kicks', 'Suicide Dive', 'Heel Hook'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#991B1B',
        archetype: 'technician',
        image_url: '/images/wrestlers/male/daniel-bryan.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Bryan Danielson; Cagematch.net (1999-10-04 debut & 2024-10-12 WrestleDream)',
        milestones: [
          {
            milestone_date: '1999-10-04',
            title: 'Texas Wrestling Academy Debut',
            description: 'Made his pro debut shortly after training under Shawn Michaels and Rudy Boy Gonzalez.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2014-04-06',
            title: 'WrestleMania XXX Miracle in New Orleans',
            description: 'Defeated Triple H, Randy Orton, and Batista in one night to win the WWE World Heavyweight Championship.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2024-10-12',
            title: 'WrestleDream Final Full-Time Bout',
            description: 'Defended the AEW World Championship against Jon Moxley in Tacoma, Washington.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'dolph-ziggler',
        name: 'Dolph Ziggler',
        full_name: 'Nicholas Theodore Nemeth',
        moniker: 'The Showoff',
        career_period: '2004–Present',
        height: '6\'0"',
        weight_lbs: 218,
        hometown: 'Hollywood, Florida',
        nationality: 'American',
        wrestling_style: 'High-Tempo Showoff Technician',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        era_id: eraMap['modern-global-era'],
        debut_year: 2004,
        debut_date: '2004-11-03',
        last_match_date: null,
        early_career:
          'Set Kent State University’s all-time amateur wrestling wins record before signing with WWE developmental in 2004 and competing in OVW as Nic Nemeth.',
        pro_debut:
          'Made his verified OVW developmental debut on November 3, 2004 prior to capturing Money in the Bank and multiple Intercontinental Championships.',
        career_highlights:
          'Delivered one of Monday Night Raw’s loudest post-WrestleMania cash-ins on April 8, 2013 to win the World Heavyweight Championship, survived 3-on-1 at Survivor Series 2014, and went on to capture both the IWGP Global and TNA World titles.',
        major_achievements:
          '2x World Heavyweight Champion, 6x Intercontinental Champion, 2x United States Champion, 1x TNA World Champion, 1x IWGP Global Heavyweight Champion, 2012 Money in the Bank Winner.',
        retirement_status:
          'Remains an active international main-event champion across TNA Wrestling, NJPW, and AAA.',
        entrance_theme_title: 'Dolph Ziggler Entrance Theme',
        entrance_theme_url: '/audio/male/dolph-ziggler.mp3',
        bio: 'Kent State amateur record-holder known for breathless selling, athletic Superkicks, and one of the loudest Money in the Bank cash-ins in television history.',
        finisher: 'Zig Zag / Superkick',
        signature_moves: ['Famouser', 'Jumping DDT', 'Heartstopper Elbow'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#EC4899',
        archetype: 'showman',
        image_url: '/images/wrestlers/male/dolph-ziggler.svg',
        banner_image_url: '/images/events/backlash-2000.svg',
        featured: false,
        source_references:
          'Wikipedia: Nic Nemeth; Cagematch.net OVW 2004-11-03 debut & active TNA/NJPW match log',
        milestones: [
          {
            milestone_date: '2004-11-03',
            title: 'OVW Pro Debut',
            description: 'Stepped into competitive OVW ring action following his record-setting Kent State amateur career.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2013-04-08',
            title: 'Post-WrestleMania Cash-In',
            description: 'Cashed in Money in the Bank on Alberto Del Rio to capture the World Heavyweight Championship.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'jeff-hardy',
        name: 'Jeff Hardy',
        full_name: 'Jeffrey Nero Hardy',
        moniker: 'The Charismatic Enigma',
        career_period: '1993–Present',
        height: '6\'1"',
        weight_lbs: 225,
        hometown: 'Cameron, North Carolina',
        nationality: 'American',
        wrestling_style: 'Daredevil Highflyer',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        era_id: eraMap['ruthless-iron-era'],
        debut_year: 1993,
        debut_date: '1993-10-15',
        last_match_date: null,
        early_career:
          'Founded backyard Trampoline Wrestling Federation and Organization of Modern Extreme Grappling Arts (OMEGA) alongside Matt Hardy in North Carolina before becoming a WWF teenage stunt regular.',
        pro_debut:
          'Made his documented pro wrestling debut on October 15, 1993 in North Carolina before revolutionizing tag-team ladder matches with Matt Hardy.',
        career_highlights:
          'Redefined aerial risk inside Triangle Ladder and TLC wars at WrestleMania 2000 and X-Seven, pushed The Undertaker to the limit in a 2002 Raw Ladder Match, and won the WWE Championship at Armageddon 2008.',
        major_achievements:
          '1x WWE Champion, 2x World Heavyweight Champion, 5x Intercontinental Champion, 9x WWE/World Tag Team Champion, 3x TNA World Heavyweight Champion, Grand Slam Champion.',
        retirement_status:
          'Continues competing as an active international tag-team and singles attraction alongside Matt Hardy in TNA Wrestling.',
        entrance_theme_title: 'Jeff Hardy Entrance Theme',
        entrance_theme_url: '/audio/male/jeef-hardy.mp3',
        bio: 'Fearless aerial icon and TLC pioneer whose gravity-defying Swanton Bombs off towering ladders captured generations of fans.',
        finisher: 'Swanton Bomb / Twist of Fate',
        signature_moves: ['Whisper in the Wind', 'Poetry in Motion', 'Leg Drop to Midsection'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#7C3AED',
        archetype: 'highflyer',
        image_url: '/images/wrestlers/male/jeff-hardy.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Jeff Hardy; Cagematch.net & Wrestling Museum (1993-10-15 debut & active TNA record)',
        milestones: [
          {
            milestone_date: '1993-10-15',
            title: 'North Carolina Independent Debut',
            description: 'Began competing professionally across North Carolina independent circuits.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2008-12-14',
            title: 'First WWE Championship at Armageddon',
            description: 'Pinned Edge in Buffalo to capture his first WWE Championship after a decade-long chase.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'john-cena',
        name: 'John Cena',
        full_name: 'John Felix Anthony Cena',
        moniker: 'The Prototype / Never Seen 17',
        career_period: '1999–2025',
        height: '6\'1"',
        weight_lbs: 251,
        hometown: 'West Newbury, Massachusetts',
        nationality: 'American',
        wrestling_style: 'Powerhouse Showman',
        alignment: 'Face',
        status: 'Legend',
        division: 'Heavyweight',
        era_id: eraMap['ruthless-iron-era'],
        debut_year: 1999,
        debut_date: '1999-11-05',
        last_match_date: '2025-12-13',
        early_career:
          'Former Springfield College All-American football captain who trained at Ultimate Pro Wrestling (UPW) as The Prototype before graduating from Ohio Valley Wrestling in 2002.',
        pro_debut:
          'Debuted as The Prototype at UPW Overload in Santa Ana, California on November 5, 1999 before answering Kurt Angle’s Ruthless Aggression challenge on June 27, 2002.',
        career_highlights:
          'Anchored WWE’s global flagship for two decades across epic rivalries with Edge, Randy Orton, The Rock, CM Punk, and AJ Styles, winning an unmatched world championship total and completing his historic 2025 Farewell Tour.',
        major_achievements:
          'Record Multi-Time World Champion, 5x United States Champion, 4x Tag Team Champion, 2x Royal Rumble Winner (2008, 2013), 2012 Money in the Bank Winner.',
        retirement_status:
          'Completed his year-long 2025 farewell schedule on December 13, 2025 at Saturday Night’s Main Event XLII in Washington, D.C.',
        entrance_theme_title: 'John Cena Entrance Theme',
        entrance_theme_url: '/audio/male/john-cena.mp3',
        bio: 'The standard-bearer of the Ruthless Aggression and PG eras whose Hustle, Loyalty, and Respect ethos carried nearly two decades of main events.',
        finisher: 'Attitude Adjustment / STF',
        signature_moves: ['Five Knuckle Shuffle', 'Proto-Bomb', 'Springboard Stunner'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#EA580C',
        archetype: 'showman',
        image_url: '/images/wrestlers/male/john-cena.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: John Cena; Cagematch.net (1999-11-05 UPW debut & 2025-12-13 final match)',
        milestones: [
          {
            milestone_date: '1999-11-05',
            title: 'UPW Overload Debut',
            description: 'Stepped into Ultimate Pro Wrestling competition in Santa Ana as The Prototype.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2005-04-03',
            title: 'First WWE Championship at WrestleMania 21',
            description: 'Defeated JBL at Staples Center in Los Angeles for his first World Championship.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2025-12-13',
            title: "Saturday Night's Main Event Farewell Match",
            description: 'Concluded his historic 2025 farewell tour in Washington, D.C.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'mark-henry',
        name: 'Mark Henry',
        full_name: 'Mark Jerrold Henry',
        moniker: "The World's Strongest Man",
        career_period: '1996–2018',
        height: '6\'4"',
        weight_lbs: 399,
        hometown: 'Silsbee, Texas',
        nationality: 'American',
        wrestling_style: 'Olympic Super-Heavyweight Powerhouse',
        alignment: 'Tweener',
        status: 'Hall of Fame',
        division: 'Heavyweight',
        era_id: eraMap['ruthless-iron-era'],
        debut_year: 1996,
        debut_date: '1996-09-22',
        last_match_date: '2018-04-27',
        early_career:
          'Two-time U.S. Olympic weightlifter (1992, 1996), 2002 Arnold Strongman Classic winner, and legitimate world powerlifting record holder who trained under Bret Hart and Dory Funk Jr.',
        pro_debut:
          'Made his official televised WWF PPV debut defeating Jerry "The King" Lawler at In Your House 10: Mind Games on September 22, 1996.',
        career_highlights:
          'Joined the Nation of Domination, captured the ECW Championship in 2008, unleashed the unforgettable 2011 "Hall of Pain" World Heavyweight Championship run, and fooled the wrestling world with his 2013 salmon-jacket retirement swerve.',
        major_achievements:
          '1x World Heavyweight Champion, 1x ECW Champion, 1x European Champion, 2002 Arnold Strongman Classic Champion, Hall of Fame Class of 2018.',
        retirement_status:
          'Inducted into the Hall of Fame in 2018; made his final official ring appearance at the Greatest Royal Rumble on April 27, 2018.',
        entrance_theme_title: 'Mark Henry Entrance Theme',
        entrance_theme_url: '/audio/male/mark-henry.mp3',
        bio: 'Olympic weightlifter and Arnold Strongman Champion whose unstoppable Hall of Pain World Heavyweight Championship run terrified an entire locker room.',
        finisher: "World's Strongest Slam",
        signature_moves: ["World's Strongest Splash", 'Bearhug', 'Running Powerslam'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#991B1B',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/male/mark-henry.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        source_references:
          'Wikipedia: Mark Henry; Cagematch.net (1996-09-22 In Your House debut & 2018-04-27 Greatest Royal Rumble)',
        milestones: [
          {
            milestone_date: '1996-09-22',
            title: 'In Your House 10 PPV Debut',
            description: 'Defeated Jerry Lawler in Philadelphia in his first televised WWF match.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2011-09-18',
            title: 'Hall of Pain World Heavyweight Title Win',
            description: 'Pinned Randy Orton at Night of Champions 2011 to capture the World Heavyweight Championship.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2018-04-27',
            title: 'Final Official Appearance at Greatest Royal Rumble',
            description: 'Entered the 50-man Greatest Royal Rumble match weeks after his Hall of Fame induction.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'randy-orton',
        name: 'Randy Orton',
        full_name: 'Randal Keith Orton',
        moniker: 'The Viper / The Legend Killer',
        career_period: '2000–Present',
        height: '6\'5"',
        weight_lbs: 275,
        hometown: 'St. Louis, Missouri',
        nationality: 'American',
        wrestling_style: 'Calculated Striker / Precision Technician',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        era_id: eraMap['ruthless-iron-era'],
        debut_year: 2000,
        debut_date: '2000-03-18',
        last_match_date: null,
        early_career:
          'Third-generation superstar (son of Hall of Famer Cowboy Bob Orton Jr.) who debuted in St. Louis under MMWA-SICW before training alongside Cena, Batista, and Lesnar in OVW.',
        pro_debut:
          'Stepped into MMWA-SICW competition in St. Louis on March 18, 2000 before rising alongside Triple H and Ric Flair in Evolution.',
        career_highlights:
          'Became the youngest World Heavyweight Champion in history at SummerSlam 2004 (age 24), earned the Legend Killer and Apex Predator monikers, hit countless RKO "Outta Nowhere" finishes, and captured 14 World Championships.',
        major_achievements:
          '10x WWE Champion, 4x World Heavyweight Champion (14 World Titles), 1x Intercontinental Champion, 1x United States Champion, 4x Tag Team Champion, 2x Royal Rumble Winner (2009, 2017), 2013 MITB, Grand Slam Champion.',
        retirement_status:
          'Returned from back surgery in late 2023 and remains an active main-event competitor on WWE SmackDown.',
        entrance_theme_title: 'Randy Orton Entrance Theme',
        entrance_theme_url: '/audio/male/randy-orton.aac',
        bio: 'Third-generation Apex Predator whose cold precision, iconic Evolution rise, and lightning-fast RKO Outta Nowhere have defined over two decades of main events.',
        finisher: 'RKO / Punt Kick',
        signature_moves: ['Elevated Draping DDT', 'Snap Powerslam', 'Garvin Stomp'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#10B981',
        archetype: 'brawler',
        image_url: '/images/wrestlers/male/randy-orton.svg',
        banner_image_url: '/images/events/backlash-2000.svg',
        featured: false,
        source_references:
          'Wikipedia: Randy Orton; Cagematch.net Randal Orton career log (2000-03-18 debut & active SmackDown roster)',
        milestones: [
          {
            milestone_date: '2000-03-18',
            title: 'St. Louis Independent Debut',
            description: 'Competed for MMWA-SICW in St. Louis prior to signing with WWE.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2004-08-15',
            title: 'Youngest World Heavyweight Champion',
            description: 'Defeated Chris Benoit at SummerSlam 2004 in Toronto at age 24.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'rey-mysterio',
        name: 'Rey Mysterio',
        full_name: 'Óscar Gutiérrez Rubio',
        moniker: 'The Master of the 619',
        career_period: '1989–Present',
        height: '5\'6"',
        weight_lbs: 175,
        hometown: 'San Diego, California',
        nationality: 'American / Mexican',
        wrestling_style: 'Lucha Libre Highflyer',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        era_id: eraMap['ruthless-iron-era'],
        debut_year: 1989,
        debut_date: '1989-04-30',
        last_match_date: null,
        early_career:
          'Trained in Tijuana under his uncle Rey Misterio Sr. and debuted at age 14 before transforming light-heavyweight wrestling worldwide in AAA, ECW, and WCW.',
        pro_debut:
          'Made his documented lucha libre debut in Tijuana on April 30, 1989 at age 14 under the name Colibrí.',
        career_highlights:
          'Anchored WCW’s revolutionary Cruiserweight division including the Halloween Havoc 1997 classic against Eddie Guerrero, won the 2006 Royal Rumble from entry #2 to capture the World Heavyweight Championship at WrestleMania 22, and earned 2023 Hall of Fame induction while still competing.',
        major_achievements:
          '1x WWE Champion, 2x World Heavyweight Champion, 2x Intercontinental Champion, 3x United States Champion, 8x Cruiserweight Champion, 4x Tag Team Champion, 2006 Royal Rumble Winner, Hall of Fame Class of 2023.',
        retirement_status:
          'Inducted into the Hall of Fame in 2023 and continues competing actively on WWE television.',
        entrance_theme_title: 'Rey Mysterio Entrance Theme',
        entrance_theme_url: '/audio/male/rey-mysterio.aac',
        bio: 'San Diego lucha libre trailblazer whose masked elegance, impossible aerial innovations, and 2006 Royal Rumble miracle inspired highflyers worldwide.',
        finisher: '619 / Droppin’ Da Dime',
        signature_moves: ['West Coast Pop', 'Springboard Hurricanrana', 'Seated Senton'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#2563EB',
        archetype: 'highflyer',
        image_url: '/images/wrestlers/male/rey-mysterio.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Rey Mysterio; Cagematch.net Óscar Gutiérrez archive (1989-04-30 Tijuana debut & 2023 HOF)',
        milestones: [
          {
            milestone_date: '1989-04-30',
            title: 'Tijuana Lucha Libre Debut at Age 14',
            description: 'Made his earliest verified pro ring match in Tijuana as Colibrí.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2006-04-02',
            title: 'WrestleMania 22 World Heavyweight Title Win',
            description: 'Capped his 2006 Royal Rumble victory by winning the World Heavyweight Championship in Chicago.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'sheamus',
        name: 'Sheamus',
        full_name: 'Stephen Farrelly',
        moniker: 'The Celtic Warrior',
        career_period: '2002–Present',
        height: '6\'3"',
        weight_lbs: 267,
        hometown: 'Dublin, Ireland',
        nationality: 'Irish',
        wrestling_style: 'Hard-Hitting Brawler',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        era_id: eraMap['modern-global-era'],
        debut_year: 2002,
        debut_date: '2002-05-01',
        last_match_date: null,
        early_career:
          'Trained at Larry Sharpe’s Monster Factory in April 2002 before rising rapidly in Irish Whip Wrestling (IWW) in Dublin as Sheamus O’Shaunessy.',
        pro_debut:
          'Entered official European and American independent ring competition in May 2002 before stunning John Cena in a Tables Match for his first WWE Championship in December 2009.',
        career_highlights:
          'First Irish-born World Champion in WWE history, 2010 King of the Ring, 2012 Royal Rumble Winner, five-time Tag Team Champion alongside Cesaro in The Bar, and author of brutal Clash at the Castle and WrestleMania brawls.',
        major_achievements:
          '3x WWE Champion, 1x World Heavyweight Champion, 3x United States Champion, 5x Tag Team Champion, 2010 King of the Ring, 2012 Royal Rumble Winner, 2015 Money in the Bank Winner.',
        retirement_status:
          'Continues battling on WWE Raw in physical banger-after-banger heavyweight contests.',
        entrance_theme_title: 'Sheamus Entrance Theme',
        entrance_theme_url: '/audio/male/sheamus.mp3',
        bio: 'Dublin powerhouse and first Irish-born World Champion known for bone-rattling Brogue Kicks, Ten Beats of the Bodhran, and fearless hard-hitting physicality.',
        finisher: 'Brogue Kick / Celtic Cross',
        signature_moves: ['Ten Beats of the Bodhran', 'Irish Curse Backbreaker', 'White Noise'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#16A34A',
        archetype: 'brawler',
        image_url: '/images/wrestlers/male/sheamus.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        source_references:
          'Wikipedia: Sheamus; Cagematch.net Stephen Farrelly profile (May 2002 debut & active Raw roster)',
        milestones: [
          {
            milestone_date: '2002-05-01',
            title: '2002 Pro Debut After Monster Factory Training',
            description: 'Began official pro competition in May 2002 before becoming a dominant IWW Heavyweight Champion in Ireland.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2009-12-13',
            title: 'First Irish-Born WWE Champion',
            description: 'Dethroned John Cena in a Tables Match at TLC 2009 in San Antonio.',
            milestone_type: 'Championship',
          },
        ],
      },
      // --- 7 FEMALE SUPERSTARS (/audio/female/) ---
      {
        slug: 'aj-lee',
        name: 'AJ Lee',
        full_name: 'April Jeanette Mendez',
        moniker: 'The Black Widow',
        career_period: '2007–2015',
        height: '5\'2"',
        weight_lbs: 115,
        hometown: 'Union City, New Jersey',
        nationality: 'American',
        wrestling_style: 'Technical Submission Specialist',
        alignment: 'Face',
        status: 'Retired',
        division: "Women's",
        gender: 'Female',
        era_id: eraMap['modern-global-era'],
        debut_year: 2007,
        debut_date: '2007-09-29',
        last_match_date: '2015-03-30',
        early_career:
          'Trained under Jay Lethal on the New Jersey independent circuit as Miss April, winning the Women Superstars Uncensored (WSU) Tag Team Championship before signing with WWE.',
        pro_debut:
          'Began wrestling on the New Jersey independent circuit in September 2007 before rising through FCW and NXT Season 3.',
        career_highlights:
          'Pioneered character complexity and serious in-ring storytelling during a record-setting 295-day Divas Championship reign, capturing the title three times and winning Diva of the Year Slammy honors.',
        major_achievements:
          '3x WWE Divas Champion (record 295-day reign), 2x Slammy Award Winner for Diva of the Year (2012, 2014).',
        retirement_status:
          'Retired from in-ring competition following her tag match win on Monday Night Raw on March 30, 2015 and authored a New York Times bestselling memoir.',
        entrance_theme_title: 'AJ Lee Entrance Theme',
        entrance_theme_url: '/audio/female/aj-lee.aac',
        bio: 'Union City trailblazer and three-time champion who elevated women’s wrestling storytelling and forced tapping submissions with the Black Widow.',
        finisher: 'Black Widow / Shining Wizard',
        signature_moves: ['Spinning Heel Kick', 'Tornado DDT', 'Running Crossbody'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#EC4899',
        archetype: 'technician',
        image_url: '/images/wrestlers/female/aj-lee.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: AJ Lee; Cagematch.net April Mendez archive (2007 indie debut & March 2015 final match)',
        milestones: [
          {
            milestone_date: '2007-09-29',
            title: 'New Jersey Independent Debut',
            description: 'Made her earliest verified independent ring appearance as Miss April.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2013-06-16',
            title: 'First Divas Championship at Payback',
            description: 'Submitted Kaitlyn in Chicago to launch a historic 295-day title reign.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2015-03-30',
            title: 'Post-WrestleMania Raw Farewell Match',
            description: 'Competed alongside Paige and Naomi on Raw before retiring in April 2015.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'alexa-bliss',
        name: 'Alexa Bliss',
        full_name: 'Alexis Kaufman',
        moniker: 'Five Feet of Fury / The Goddess',
        career_period: '2013–Present',
        height: '5\'1"',
        weight_lbs: 102,
        hometown: 'Columbus, Ohio',
        nationality: 'American',
        wrestling_style: 'Agile Aerialist / Striker',
        alignment: 'Face',
        status: 'Active',
        division: "Women's",
        gender: 'Female',
        era_id: eraMap['modern-global-era'],
        debut_year: 2013,
        debut_date: '2013-09-20',
        last_match_date: null,
        early_career:
          'Former Division I cheerleader and Arnold Classic fitness competitor from Columbus, Ohio who joined WWE’s Performance Center in 2013.',
        pro_debut:
          'Stepped into NXT live-event competition on September 20, 2013 before becoming the first woman to win both the Raw and SmackDown Women’s Championships.',
        career_highlights:
          'Won the inaugural Women’s Elimination Chamber Match in 2018, cashed in Money in the Bank the same night she won the briefcase, and captured Women’s Tag Team gold.',
        major_achievements:
          '3x Raw Women’s Champion, 2x SmackDown Women’s Champion, 3x WWE Women’s Tag Team Champion, 2018 Money in the Bank Winner, Triple Crown Champion.',
        retirement_status:
          'Active WWE Women’s Division Triple Crown competitor.',
        entrance_theme_title: 'Alexa Bliss Entrance Theme',
        entrance_theme_url: '/audio/female/alexa-bliss.mp3',
        bio: 'Columbus Dynamo and Women’s Triple Crown Champion combining explosive Twisted Bliss agility with razor-sharp mic command.',
        finisher: 'Twisted Bliss / Bliss DDT',
        signature_moves: ['Insult to Injury', 'Sunset Flip Powerbomb', 'Right Hand Knockout'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#EC4899',
        archetype: 'highflyer',
        image_url: '/images/wrestlers/female/alexa-bliss.svg',
        banner_image_url: '/images/events/backlash-2000.svg',
        featured: false,
        source_references:
          'Wikipedia: Alexa Bliss; Cagematch.net Alexis Kaufman profile (2013-09-20 NXT debut & WWE Women’s titles)',
        milestones: [
          {
            milestone_date: '2013-09-20',
            title: 'NXT In-Ring Debut',
            description: 'Made her official pro wrestling debut in WWE’s NXT developmental system.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2018-06-17',
            title: 'Money in the Bank Winner & Same-Night Cash-In',
            description: 'Captured the briefcase and immediately won the Raw Women’s Championship in Rosemont.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'charlotte-flair',
        name: 'Charlotte Flair',
        full_name: 'Ashley Elizabeth Fliehr',
        moniker: 'The Queen',
        career_period: '2013–Present',
        height: '5\'10"',
        weight_lbs: 143,
        hometown: 'Charlotte, North Carolina',
        nationality: 'American',
        wrestling_style: 'Athletic Technical Powerhouse',
        alignment: 'Heel',
        status: 'Active',
        division: "Women's",
        gender: 'Female',
        era_id: eraMap['modern-global-era'],
        debut_year: 2013,
        debut_date: '2013-07-17',
        last_match_date: null,
        early_career:
          'Daughter of two-time Hall of Famer Ric Flair and standout Division I volleyball player at Appalachian State before training at WWE developmental.',
        pro_debut:
          'Made her televised NXT in-ring debut defeating Bayley on July 17, 2013.',
        career_highlights:
          'Anchored the Women’s Evolution alongside Sasha Banks, Becky Lynch, and Bayley, co-headlined WrestleMania 35, fought inside Hell in a Cell, and captured fourteen combined WWE Women’s World Championships.',
        major_achievements:
          '6x Raw Women’s Champion, 7x SmackDown Women’s Champion, 2x NXT Women’s Champion, 1x Divas Champion, 2020 Royal Rumble Winner, Grand Slam Champion.',
        retirement_status:
          'Active SmackDown main-eventer holding one of the most decorated championship resumes in wrestling history.',
        entrance_theme_title: 'Charlotte Flair Entrance Theme',
        entrance_theme_url: '/audio/female/charlotte-flair.mp3',
        bio: 'Fourteen-time Women’s World Champion and WrestleMania headliner combining supreme athleticism, Natural Selection, and the bridging Figure-Eight Leglock.',
        finisher: 'Figure-Eight Leglock / Natural Selection',
        signature_moves: ['Big Boot', 'Moonsault', 'Spanish Fly'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#D4AF37',
        archetype: 'technician',
        image_url: '/images/wrestlers/female/charlotte-flair.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Charlotte Flair; Cagematch.net Ashley Fliehr profile (2013-07-17 NXT TV debut & active WWE roster)',
        milestones: [
          {
            milestone_date: '2013-07-17',
            title: 'NXT Television Debut Victory',
            description: 'Defeated Bayley on NXT TV in her first televised match.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2019-04-07',
            title: 'Historic WrestleMania 35 Main Event',
            description: 'Competed against Becky Lynch and Ronda Rousey in the first all-women WrestleMania main event.',
            milestone_type: 'Immortal Moment',
          },
        ],
      },
      {
        slug: 'nikki-bella',
        name: 'Nikki Bella',
        full_name: 'Stephanie Nicole Garcia-Colace',
        moniker: 'Fearless Nikki',
        career_period: '2007–2022',
        height: '5\'6"',
        weight_lbs: 125,
        hometown: 'Scottsdale, Arizona',
        nationality: 'American',
        wrestling_style: 'Powerhouse Striker',
        alignment: 'Face',
        status: 'Hall of Fame',
        division: "Women's",
        gender: 'Female',
        era_id: eraMap['modern-global-era'],
        debut_year: 2007,
        debut_date: '2007-09-15',
        last_match_date: '2022-01-29',
        early_career:
          'Signed alongside twin sister Brie Bella in 2007 and trained inside Florida Championship Wrestling (FCW) in Tampa.',
        pro_debut:
          'Made her developmental FCW in-ring debut on September 15, 2007 before rising as The Bella Twins on SmackDown and Raw.',
        career_highlights:
          'Evolved into a dominant powerhouse champion holding the Divas Championship for a landmark 301-day reign, headlined WWE Evolution 2018 against Ronda Rousey, and entered the Hall of Fame in 2020.',
        major_achievements:
          '2x WWE Divas Champion (301-day reign), Hall of Fame Class of 2020 (The Bella Twins).',
        retirement_status:
          'Inducted into the Hall of Fame as part of the Class of 2020 and appeared in the 2022 Women’s Royal Rumble match on January 29, 2022.',
        entrance_theme_title: 'Nikki Bella Entrance Theme',
        entrance_theme_url: '/audio/female/nikki-bella.aac',
        bio: 'Fearless powerhouse champion and Hall of Famer who set a 301-day Divas title milestone and main-evented WWE Evolution.',
        finisher: 'Rack Attack 2.0 / Bella Buster',
        signature_moves: ['Misawa Forearm', 'Alabama Slam', 'Springboard Enzuigiri'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#E11D48',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/female/nikki-bella.svg',
        banner_image_url: '/images/events/montreal-clash-1997.svg',
        featured: false,
        source_references:
          'Wikipedia: Nikki Bella; Cagematch.net Nicole Garcia archive (2007-09-15 FCW debut & 2022-01-29 Royal Rumble)',
        milestones: [
          {
            milestone_date: '2007-09-15',
            title: 'FCW Developmental Debut',
            description: 'Made her official ring debut alongside Brie Bella in Florida Championship Wrestling.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2014-11-23',
            title: 'Second Divas Championship Victory',
            description: 'Defeated AJ Lee at Survivor Series 2014 to embark on a 301-day reign.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'paige',
        name: 'Paige',
        full_name: 'Saraya-Jade Bevis',
        moniker: 'The Anti-Diva / Saraya',
        career_period: '2006–Present',
        height: '5\'8"',
        weight_lbs: 121,
        hometown: 'Norwich, England',
        nationality: 'British',
        wrestling_style: 'Submission Brawler',
        alignment: 'Tweener',
        status: 'Active',
        division: "Women's",
        gender: 'Female',
        era_id: eraMap['modern-global-era'],
        debut_year: 2006,
        debut_date: '2006-04-02',
        last_match_date: null,
        early_career:
          'Raised in Norwich’s Knight wrestling dynasty, competing across British and European rings as Britani Knight before becoming the inaugural NXT Women’s Champion.',
        pro_debut:
          'Stepped into World Association of Wrestling (WAW) action in April 2006 before winning the WWE Divas Championship on her main-roster Raw debut night.',
        career_highlights:
          'Won the Divas Championship on April 7, 2014 at age 21 on her first night on Monday Night Raw, helped ignite the Women’s Revolution, returned from a five-year neck retirement in 2022 as Saraya, and captured the AEW Women’s World Championship at Wembley Stadium in 2023.',
        major_achievements:
          'Inaugural NXT Women’s Champion, 2x WWE Divas Champion, 1x AEW Women’s World Champion (All In Wembley 2023).',
        retirement_status:
          'Made a dramatic medical comeback in 2022 after nearly five years away and continues competing under the name Saraya.',
        entrance_theme_title: 'Paige Entrance Theme',
        entrance_theme_url: '/audio/female/paige.aac',
        bio: 'Norwich trailblazer who won WWE gold on her Raw debut night at age 21 and mounted an inspiring 2022–2023 comeback culminating at Wembley Stadium.',
        finisher: 'Ram-Paige / PTO (Paige Tapout)',
        signature_moves: ['Knight Light', 'Running High Knee', 'Somersault Senton'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#7C3AED',
        archetype: 'brawler',
        image_url: '/images/wrestlers/female/paige.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        source_references:
          'Wikipedia: Saraya (wrestler); Cagematch.net Saraya Bevis match database (April 2006 WAW debut & 2023 Wembley All In)',
        milestones: [
          {
            milestone_date: '2006-04-02',
            title: 'WAW Independent Debut in England',
            description: 'Began official competition as Britani Knight for her family promotion.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2014-04-07',
            title: 'Raw Debut Divas Title Upset',
            description: 'Defeated AJ Lee on the night after WrestleMania XXX at age 21.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2023-08-27',
            title: 'AEW Women’s World Title at Wembley',
            description: 'Won the AEW Women’s World Championship at All In London in front of over 72,000 fans.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'rhea-ripley',
        name: 'Rhea Ripley',
        full_name: 'Demi Bennett',
        moniker: 'The Eradicator / Mami',
        career_period: '2013–Present',
        height: '5\'7"',
        weight_lbs: 165,
        hometown: 'Adelaide, Australia',
        nationality: 'Australian',
        wrestling_style: 'Dominant Powerhouse',
        alignment: 'Face',
        status: 'Active',
        division: "Women's",
        gender: 'Female',
        era_id: eraMap['modern-global-era'],
        debut_year: 2013,
        debut_date: '2013-06-29',
        last_match_date: null,
        early_career:
          'Trained in Adelaide and debuted at age 16 for Riot City Wrestling before winning the inaugural NXT UK Women’s Championship.',
        pro_debut:
          'Began competing on the Australian independent circuit in mid-2013 before becoming a defining main-event force.',
        career_highlights:
          'Entered the 2023 Women’s Royal Rumble at #1 and went over an hour to win, defeated Charlotte Flair in a WrestleMania 39 classic for the Women’s World Championship, and reigned over Monday Night Raw for 380 dominant days.',
        major_achievements:
          'Inaugural NXT UK Women’s Champion, NXT Women’s Champion, Raw Women’s Champion, Women’s World Champion (380-day reign), Women’s Tag Team Champion, 2023 Royal Rumble Winner (#1 entrant), Grand Slam Champion.',
        retirement_status:
          'Active flagship headliner of the modern WWE women’s division.',
        entrance_theme_title: 'Rhea Ripley Entrance Theme',
        entrance_theme_url: '/audio/female/rhea-ripley.aac',
        bio: 'Adelaide powerhouse and Women’s Grand Slam Champion who went wire-to-wire in the 2023 Royal Rumble and forged a dominant 380-day Women’s World reign.',
        finisher: 'Riptide / Prism Trap',
        signature_moves: ['Electric Chair Drop', 'Headbutt', 'Big Boot'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#9333EA',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/female/rhea-ripley.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Rhea Ripley; Cagematch.net Demi Bennett archive (2013 Adelaide debut & active WWE roster)',
        milestones: [
          {
            milestone_date: '2013-06-29',
            title: 'Riot City Wrestling Debut in Adelaide',
            description: 'Made her official pro wrestling debut in Australia at age 16.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2023-04-01',
            title: 'WrestleMania 39 Classic vs. Charlotte Flair',
            description: 'Captured the SmackDown/Women’s World Championship at SoFi Stadium.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'stephanie-mcmahon',
        name: 'Stephanie McMahon',
        full_name: 'Stephanie Marie McMahon',
        moniker: 'The Billion Dollar Princess',
        career_period: '1999–2018',
        height: '5\'8"',
        weight_lbs: 138,
        hometown: 'Greenwich, Connecticut',
        nationality: 'American',
        wrestling_style: 'Opportunistic Brawler / Authority Figure',
        alignment: 'Heel',
        status: 'Legend',
        division: "Women's",
        gender: 'Female',
        era_id: eraMap['attitude-warfare'],
        debut_year: 1999,
        debut_date: '1999-09-20',
        last_match_date: '2018-04-08',
        early_career:
          'Appeared in early WWF merchandise catalogs and debuted on television in 1999 before forming the McMahon-Helmsley Regime alongside Triple H.',
        pro_debut:
          'Wrestled her first televised WWF match on September 20, 1999 on Monday Night Raw alongside Test against Jeff Jarrett & Debra.',
        career_highlights:
          'Captured the WWF Women’s Championship on March 28, 2000 from Jacqueline, anchored SmackDown as General Manager in 2002–2003, formed The Authority with Triple H, and battled Ronda Rousey & Kurt Angle at WrestleMania 34.',
        major_achievements:
          '1x WWF Women’s Champion (2000), 2x Slammy Award Winner, Historic Authority Protagonist across Attitude & Modern Eras.',
        retirement_status:
          'Final official in-ring match occurred at WrestleMania 34 on April 8, 2018 in New Orleans.',
        entrance_theme_title: 'Stephanie McMahon Entrance Theme',
        entrance_theme_url: '/audio/female/stephanie-mcmahon.mp3',
        bio: 'Central figure of the McMahon-Helmsley Regime and The Authority who captured the Women’s Championship in 2000 and stepped into WrestleMania 34’s spotlight.',
        finisher: 'Pedigree / Slap Shot',
        signature_moves: ['Lou Thesz Press', 'Spear', 'Armlock Submission'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#DC2626',
        archetype: 'showman',
        image_url: '/images/wrestlers/female/stephanie-mcmahon.svg',
        banner_image_url: '/images/events/backlash-2000.svg',
        featured: false,
        source_references:
          'Wikipedia: Stephanie McMahon; Cagematch.net & ProFightDB (1999-09-20 Raw debut & 2018-04-08 WrestleMania 34)',
        milestones: [
          {
            milestone_date: '1999-09-20',
            title: 'Monday Night Raw In-Ring Debut',
            description: 'Teamed with Test to defeat Jeff Jarrett & Debra in her first televised match.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2000-03-28',
            title: 'WWF Women’s Championship Victory',
            description: 'Pinned Jacqueline on SmackDown in San Antonio to win the Women’s Championship.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2018-04-08',
            title: 'WrestleMania 34 Mixed Tag Match',
            description: 'Teamed with Triple H against Ronda Rousey & Kurt Angle in New Orleans.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      // --- 24 ADDITIONAL MALE SUPERSTARS (/audio/male/) ---
      {
        slug: 'aj-styles',
        name: 'AJ Styles',
        full_name: 'Allen Neal Jones',
        moniker: 'The Phenomenal One',
        career_period: '1999–Present',
        height: '5\'11"',
        weight_lbs: 218,
        hometown: 'Gainesville, Georgia',
        nationality: 'American',
        wrestling_style: 'Phenomenal Aerial & Technical Specialist',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 1999,
        debut_date: '1999-02-15',
        last_match_date: null,
        early_career:
          'Trained under Rick Michaels in Georgia and rose as the cornerstone of TNA Wrestling and leader of Bullet Club in New Japan Pro-Wrestling.',
        pro_debut:
          'Made his documented pro debut on February 15, 1999 before capturing top World Championships across TNA, NJPW (IWGP), and WWE.',
        career_highlights:
          'Two-time IWGP Heavyweight Champion, two-time WWE Champion (including a 371-day reign), faced The Undertaker in the WrestleMania 36 Boneyard Match, and earned Triple Crown and Grand Slam honors.',
        major_achievements:
          '2x WWE Champion, 2x IWGP Heavyweight Champion, 5x NWA/TNA World Champion, 1x Intercontinental Champion, 3x United States Champion, Grand Slam Champion.',
        retirement_status:
          'Active main-event veteran competing internationally across WWE.',
        entrance_theme_title: 'AJ Styles Entrance Theme',
        entrance_theme_url: '/audio/male/aj-styles.mp3',
        bio: 'Gainesville phenomenon acclaimed worldwide for mastering NJPW, TNA, and WWE main events through the Styles Clash and Phenomenal Forearm.',
        finisher: 'Styles Clash / Phenomenal Forearm',
        signature_moves: ['Calf Crusher', 'Spiral Tap', 'Pele Kick'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#2563EB',
        archetype: 'technician',
        image_url: '/images/wrestlers/male/aj-styles.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: AJ Styles; Cagematch.net Allen Jones database (1999-02-15 debut & active WWE career)',
        milestones: [
          {
            milestone_date: '1999-02-15',
            title: 'Georgia Independent Debut',
            description: 'Entered official independent competition after training under Rick Michaels.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2016-09-11',
            title: 'First WWE Championship at Backlash',
            description: 'Pinned Dean Ambrose in Richmond to win his first WWE Championship.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'alberto-del-rio',
        name: 'Alberto Del Rio',
        full_name: 'José Alberto Rodríguez',
        moniker: 'The Essence of Excellence',
        career_period: '2000–Present',
        height: '6\'5"',
        weight_lbs: 239,
        hometown: 'San Luis Potosí, Mexico',
        nationality: 'Mexican',
        wrestling_style: 'Lucha Technical Aristocrat',
        alignment: 'Heel',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2000,
        debut_date: '2000-09-29',
        last_match_date: null,
        early_career:
          'Son of lucha legend Dos Caras and former Greco-Roman Pan American bronze medalist who starred in CMLL as Dos Caras Jr. before signing with WWE.',
        pro_debut:
          'Stepped into AAA competition in 2000 as Dos Caras Jr. before capturing the CMLL World Heavyweight Championship and winning WWE’s 40-Man Royal Rumble.',
        career_highlights:
          'Won the 2011 Royal Rumble and Money in the Bank Ladder Match in the same year, captured two WWE and two World Heavyweight Championships, and won the AAA Mega Championship.',
        major_achievements:
          '2x WWE Champion, 2x World Heavyweight Champion, 2x United States Champion, 2011 Royal Rumble Winner, 2011 Money in the Bank Winner, AAA Mega Champion.',
        retirement_status:
          'Continues competing actively in Mexico (AAA) and international independent promotions.',
        entrance_theme_title: 'Alberto Del Rio Entrance Theme',
        entrance_theme_url: '/audio/male/alberto-del-rio.aac',
        bio: 'San Luis Potosí technician and 2011 Royal Rumble winner who paired aristocratic swagger with the snapping Cross Armbreaker.',
        finisher: 'Cross Armbreaker / Step-Up Enzuigiri',
        signature_moves: ['Tilt-a-Whirl Backbreaker', 'Superkick', 'Double Foot Stomp'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#D4AF37',
        archetype: 'technician',
        image_url: '/images/wrestlers/male/alberto-del-rio.svg',
        banner_image_url: '/images/events/montreal-clash-1997.svg',
        featured: false,
        source_references:
          'Wikipedia: Alberto Del Rio; Cagematch.net José Rodríguez database (2000 Dos Caras Jr. debut & 2011 Royal Rumble)',
        milestones: [
          {
            milestone_date: '2000-09-29',
            title: 'Mexican Ring Debut as Dos Caras Jr.',
            description: 'Began competing professionally in Mexico following his Greco-Roman amateur career.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2011-01-30',
            title: '40-Man Royal Rumble Victory',
            description: 'Eliminated Santino Marella in Boston to win the largest Royal Rumble at that time.',
            milestone_type: 'Career Milestone',
          },
        ],
      },
      {
        slug: 'batista',
        name: 'Batista',
        full_name: 'David Michael Bautista Jr.',
        moniker: 'The Animal',
        career_period: '1999–2019',
        height: '6\'6"',
        weight_lbs: 290,
        hometown: 'Washington, D.C.',
        nationality: 'American',
        wrestling_style: 'Dominant Powerhouse',
        alignment: 'Face',
        status: 'Legend',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['ruthless-iron-era'],
        debut_year: 1999,
        debut_date: '1999-10-30',
        last_match_date: '2019-04-07',
        early_career:
          'Trained at Afa Anoa’i’s Wild Samoan Training Center in Pennsylvania before sharpening his power offense in OVW as Leviathan.',
        pro_debut:
          'Debuted as Khan in Wild Xtreme Wrestling (WXW) on October 30, 1999 before forming Evolution alongside Triple H, Ric Flair, and Randy Orton.',
        career_highlights:
          'Won the 2005 and 2014 Royal Rumbles, turned against Triple H to win the World Heavyweight Championship at WrestleMania 21 in Hollywood, and defeated The Undertaker and John Cena on PPV main events.',
        major_achievements:
          '4x World Heavyweight Champion, 2x WWE Champion (6 World Titles), 4x Tag Team Champion, 2x Royal Rumble Winner (2005, 2014).',
        retirement_status:
          'Officially retired from pro wrestling following his WrestleMania 35 No Holds Barred match against Triple H on April 7, 2019.',
        entrance_theme_title: 'Batista Entrance Theme',
        entrance_theme_url: '/audio/male/batista.mp3',
        bio: 'Six-time World Champion and two-time Royal Rumble winner whose thunderous Batista Bomb propelled him from Evolution into WrestleMania main events.',
        finisher: 'Batista Bomb / Spear',
        signature_moves: ['Spinebuster', 'Running Powerslam', 'Full Nelson Slam'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#DC2626',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/male/batista.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Dave Bautista; Cagematch.net (1999-10-30 WXW debut & 2019-04-07 WrestleMania 35 farewell)',
        milestones: [
          {
            milestone_date: '1999-10-30',
            title: 'WXW Debut as Khan',
            description: 'Made his earliest verified match appearance after training at the Wild Samoan school.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2005-04-03',
            title: 'First World Heavyweight Title at WrestleMania 21',
            description: 'Pinned Triple H in Los Angeles with the Batista Bomb.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2019-04-07',
            title: 'WrestleMania 35 Retirement Match',
            description: 'Faced Triple H inside MetLife Stadium in his final official bout.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'bobby-lashley',
        name: 'Bobby Lashley',
        full_name: 'Franklin Roberto Lashley',
        moniker: 'The All Mighty',
        career_period: '2004–Present',
        height: '6\'3"',
        weight_lbs: 273,
        hometown: 'Junction City, Kansas',
        nationality: 'American',
        wrestling_style: 'Dominant Amateur & MMA Powerhouse',
        alignment: 'Tweener',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2004,
        debut_date: '2004-11-17',
        last_match_date: null,
        early_career:
          'Three-time NAIA National Wrestling Champion and U.S. Army Sergeant who trained in Ohio Valley Wrestling (OVW) in late 2004 before making an undefeated SmackDown arrival.',
        pro_debut:
          'Began OVW developmental competition in November 2004, ascending into an ECW, TNA, and WWE World Championship powerhouse.',
        career_highlights:
          'Captured two WWE Championships, two ECW World titles, and four TNA World Heavyweight Championships while founding The Hurt Business and defeating Drew McIntyre at WrestleMania 37.',
        major_achievements:
          '2x WWE Champion, 2x ECW World Champion, 4x TNA World Heavyweight Champion, 2x Intercontinental Champion, 3x United States Champion.',
        retirement_status:
          'Active heavyweight competitor in AEW alongside The Hurt Syndicate.',
        entrance_theme_title: 'Bobby Lashley Entrance Theme',
        entrance_theme_url: '/audio/male/bobby-lashley.mp3',
        bio: 'NAIA national champion and mixed martial artist who dominated WWE, ECW, and TNA main events with the punishing Hurt Lock and Spear.',
        finisher: 'Hurt Lock / Spear',
        signature_moves: ['Dominator', 'Spinebuster', 'Delayed Vertical Suplex'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#D4AF37',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/male/bobby-lashley.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        source_references:
          'Wikipedia: Bobby Lashley; Cagematch.net OVW 2004 developmental debut & active AEW match archive',
        milestones: [
          {
            milestone_date: '2004-11-17',
            title: 'OVW Developmental Debut',
            description: 'First stepped into WWE developmental ring action in Louisville.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2021-03-01',
            title: 'First WWE Championship Victory',
            description: 'Submitted The Miz with the Hurt Lock on Monday Night Raw.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'braun-strowman',
        name: 'Braun Strowman',
        full_name: 'Adam Joseph Scherr',
        moniker: 'The Monster Among Men',
        career_period: '2014–Present',
        height: '6\'8"',
        weight_lbs: 385,
        hometown: 'Sherrills Ford, North Carolina',
        nationality: 'American',
        wrestling_style: 'Super-Heavyweight Colossus',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2014,
        debut_date: '2014-12-19',
        last_match_date: null,
        early_career:
          'Winner of the 2012 Arnold Amateur Strongman Championship before signing with WWE and training in Orlando.',
        pro_debut:
          'Defeated Chad Gable in his NXT live-event debut in Jacksonville on December 19, 2014.',
        career_highlights:
          'Teamed with Nicholas at WrestleMania 34 to win the Raw Tag Team Titles, won the Greatest Royal Rumble 50-man match, captured Money in the Bank, and defeated Goldberg at WrestleMania 36 to win the Universal Championship.',
        major_achievements:
          '1x WWE Universal Champion, 1x Intercontinental Champion, 2x Raw Tag Team Champion, 2018 Money in the Bank Winner, Greatest Royal Rumble Winner.',
        retirement_status:
          'Active super-heavyweight competitor.',
        entrance_theme_title: 'Braun Strowman Entrance Theme',
        entrance_theme_url: '/audio/male/braun-strowman.mp3',
        bio: '6-foot-8 strongman champion who overturned ambulances on Raw and pinned Goldberg at WrestleMania 36 to win the Universal Championship.',
        finisher: 'Running Powerslam',
        signature_moves: ['Monster Express Shoulder Tackle', 'Chokeslam', 'Big Boot'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#EF4444',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/male/braun-strowman.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        source_references:
          'Wikipedia: Braun Strowman; Cagematch.net & ProFightDB (2014-12-19 NXT Jacksonville debut & WrestleMania 36)',
        milestones: [
          {
            milestone_date: '2014-12-19',
            title: 'NXT Live Event Debut',
            description: 'Pinned Chad Gable in Jacksonville in his first pro wrestling match.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2020-04-04',
            title: 'Universal Championship at WrestleMania 36',
            description: 'Defeated Goldberg to claim his first WWE World Championship.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'cm-punk',
        name: 'CM Punk',
        full_name: 'Phillip Jack Brooks',
        moniker: 'The Best in the World / Voice of the Voiceless',
        career_period: '1999–Present',
        height: '6\'2"',
        weight_lbs: 218,
        hometown: 'Chicago, Illinois',
        nationality: 'American',
        wrestling_style: 'Striker / Technical Hybrid',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 1999,
        debut_date: '1999-03-13',
        last_match_date: null,
        early_career:
          'Emerged from Chicago’s independent LWF and IWA Mid-South before capturing the Ring of Honor World Championship and revolutionizing pro promos during his 2005 "Summer of Punk".',
        pro_debut:
          'Transitioned into formal independent pro competition around March 1999 prior to conquering ROH, ECW, and WWE.',
        career_highlights:
          'Delivered the 2011 Pipebomb promo in Las Vegas and defeated John Cena at Money in the Bank in Chicago, held the WWE Championship for 434 consecutive days, captured the AEW World Championship twice, and returned dramatically to WWE in November 2023.',
        major_achievements:
          '2x WWE Champion (434-day reign), 3x World Heavyweight Champion, 2x AEW World Champion, 1x ECW Champion, 1x ROH World Champion, 2x Money in the Bank Winner (2008, 2009), Triple Crown Champion.',
        retirement_status:
          'Active main-event WWE Raw attraction after winning an acclaimed Hell in a Cell trilogy against Drew McIntyre at Bad Blood 2024.',
        entrance_theme_title: 'CM Punk Entrance Theme',
        entrance_theme_url: '/audio/male/cm-punk.mp3',
        bio: 'Straight-edge Chicago icon whose 434-day WWE Championship reign, Money in the Bank 2011 classic, and biting realism reshaped modern storytelling.',
        finisher: 'GTS (Go to Sleep) / Anaconda Vise',
        signature_moves: ['Roundhouse Kick', 'Running High Knee / Bulldog', 'Diving Elbow Drop'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#DC2626',
        archetype: 'brawler',
        image_url: '/images/wrestlers/male/cm-punk.svg',
        banner_image_url: '/images/events/montreal-clash-1997.svg',
        featured: false,
        source_references:
          'Wikipedia: CM Punk; Cagematch.net Phillip Brooks archive (1999 indie debut & active WWE Raw career)',
        milestones: [
          {
            milestone_date: '1999-03-13',
            title: 'Chicago Independent Career Start',
            description: 'Began formal independent competition in the Midwest before signing with Ring of Honor.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2011-07-17',
            title: 'Money in the Bank Hometown Triumph',
            description: 'Defeated John Cena at Allstate Arena in Chicago in a 5-star classic.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'cody-rhodes',
        name: 'Cody Rhodes',
        full_name: 'Cody Garrett Runnels Rhodes',
        moniker: 'The American Nightmare',
        career_period: '2006–Present',
        height: '6\'2"',
        weight_lbs: 222,
        hometown: 'Atlanta, Georgia',
        nationality: 'American',
        wrestling_style: 'Traditional Technical Showman',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2006,
        debut_date: '2006-05-13',
        last_match_date: null,
        early_career:
          'Two-time Georgia state high school wrestling champion and son of Hall of Famer Dusty Rhodes who entered OVW in May 2006.',
        pro_debut:
          'Wrestled his earliest OVW bouts in May 2006 before touring the world (ROH, NJPW, co-founding AEW) and returning to WWE at WrestleMania 38.',
        career_highlights:
          'Co-founded AEW and held three TNT Championships, returned triumphantly at WrestleMania 38, won consecutive Royal Rumbles (2023, 2024), and finished the story by dethroning Roman Reigns at WrestleMania XL.',
        major_achievements:
          'Undisputed WWE Champion (WrestleMania XL), NWA World Heavyweight Champion, ROH World Champion, 2x Intercontinental Champion, 3x AEW TNT Champion, 2x Royal Rumble Winner (2023, 2024), Triple Crown Champion.',
        retirement_status:
          'Active Undisputed WWE headliner.',
        entrance_theme_title: 'Cody Rhodes Entrance Theme',
        entrance_theme_url: '/audio/male/cody-rhodes.mp3',
        bio: 'Son of The American Dream who bet on himself worldwide, won back-to-back Royal Rumbles, and finished the story at WrestleMania XL.',
        finisher: 'Cross Rhodes / Cody Cutter',
        signature_moves: ['Disaster Kick', 'Bionic Elbow', 'Figure-Four Leglock'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#2563EB',
        archetype: 'showman',
        image_url: '/images/wrestlers/male/cody-rhodes.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Cody Rhodes; Cagematch.net OVW May 2006 debut & WrestleMania XL main event',
        milestones: [
          {
            milestone_date: '2006-05-13',
            title: 'OVW Developmental Debut',
            description: 'Made his earliest OVW in-ring appearance prior to forming Legacy and Team Rhodes Scholars.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2024-04-07',
            title: 'Undisputed WWE Championship at WrestleMania XL',
            description: 'Ended Roman Reigns’ 1,316-day championship reign in Philadelphia.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'dean-ambrose',
        name: 'Dean Ambrose',
        full_name: 'Jonathan David Good',
        moniker: 'The Lunatic Fringe / Jon Moxley',
        career_period: '2004–Present',
        height: '6\'4"',
        weight_lbs: 225,
        hometown: 'Cincinnati, Ohio',
        nationality: 'American',
        wrestling_style: 'Hardcore Unorthodox Brawler',
        alignment: 'Tweener',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2004,
        debut_date: '2004-06-20',
        last_match_date: null,
        early_career:
          'Trained at Les Thatcher’s Heartland Wrestling Association (HWA) in Cincinnati as Jon Moxley, winning World titles in CZW and FIP before joining WWE.',
        pro_debut:
          'Debuted in HWA in June 2004 before erupting onto WWE television alongside Roman Reigns and Seth Rollins in The Shield.',
        career_highlights:
          'Won the 2016 Money in the Bank Ladder Match and cashed in the exact same night to win the WWE Championship, reigned 351 days as US Champion, and won multiple AEW and IWGP World Heavyweight Championships.',
        major_achievements:
          '1x WWE Champion, Multiple-Time AEW World Champion, IWGP World Heavyweight Champion, 3x Intercontinental Champion, 1x United States Champion, WWE Grand Slam Champion.',
        retirement_status:
          'Active multi-promotion World Champion competing across AEW and NJPW as Jon Moxley.',
        entrance_theme_title: 'Dean Ambrose Entrance Theme',
        entrance_theme_url: '/audio/male/dean-ambrose.aac',
        bio: 'Cincinnati brawler and Shield co-founder who became a WWE Grand Slam Champion before claiming both the AEW and IWGP World Heavyweight titles.',
        finisher: 'Dirty Deeds / Death Rider',
        signature_moves: ['Lunatic Lariat', 'Diving Elbow Drop', 'Bulldog Choke'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#52525B',
        archetype: 'hardcore',
        image_url: '/images/wrestlers/male/dean-ambrose.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        source_references:
          'Wikipedia: Jon Moxley; Cagematch.net Jonathan Good database (June 2004 HWA debut & active log)',
        milestones: [
          {
            milestone_date: '2004-06-20',
            title: 'HWA Debut in Cincinnati',
            description: 'Began competing in Les Thatcher’s Heartland Wrestling Association.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2016-06-19',
            title: 'Money in the Bank Cash-In WWE Title Win',
            description: 'Cashed in on Seth Rollins in Las Vegas moments after winning the briefcase.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'drew-mcintyre',
        name: 'Drew McIntyre',
        full_name: 'Andrew McLean Galloway IV',
        moniker: 'The Scottish Warrior',
        career_period: '2001–Present',
        height: '6\'5"',
        weight_lbs: 265,
        hometown: 'Ayr, Scotland',
        nationality: 'Scottish',
        wrestling_style: 'Power Striker',
        alignment: 'Heel',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2001,
        debut_date: '2001-10-01',
        last_match_date: null,
        early_career:
          'Started training at age 15 at Frontier Wrestling Alliance (FWA) and starred across British Championship Wrestling and Insane Championship Wrestling before his WWE arrival.',
        pro_debut:
          'Competed across UK independent territories in late 2001 before rebuilding himself globally into a two-time WWE Champion.',
        career_highlights:
          'Eliminated Brock Lesnar en route to winning the 2020 Men’s Royal Rumble, defeated Lesnar at WrestleMania 36 to become the first British-born WWE Champion, and co-authored an acclaimed 2024 Hell in a Cell war vs. CM Punk.',
        major_achievements:
          '2x WWE Champion, 1x World Heavyweight Champion, 1x NXT Champion, 1x Intercontinental Champion, 2x Raw Tag Team Champion, 2020 Royal Rumble Winner, Triple Crown Champion.',
        retirement_status:
          'Active main-event WWE SmackDown attraction.',
        entrance_theme_title: 'Drew McIntyre Entrance Theme',
        entrance_theme_url: '/audio/male/drew-mcIntyre.mp3',
        bio: 'First British-born WWE Champion whose global comeback tour culminated in defeating Brock Lesnar at WrestleMania 36 with the devastating Claymore Kick.',
        finisher: 'Claymore Kick / Future Shock DDT',
        signature_moves: ['Glasgow Kiss', 'Overhead Belly-to-Belly', 'Reverse Alabama Slam'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#1D4ED8',
        archetype: 'brawler',
        image_url: '/images/wrestlers/male/drew-mcintyre.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        source_references:
          'Wikipedia: Drew McIntyre; Cagematch.net Andrew Galloway database (2001 UK debut & active WWE roster)',
        milestones: [
          {
            milestone_date: '2001-10-01',
            title: 'UK Independent Debut',
            description: 'Began his British wrestling career at age 16 before rising in BCW and ICW.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2020-04-05',
            title: 'WrestleMania 36 WWE Championship Win',
            description: 'Connected with multiple Claymore Kicks to defeat Brock Lesnar.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'finn-balor',
        name: 'Finn Bálor',
        full_name: 'Fergal Devitt',
        moniker: 'The Demon / Prince Devitt',
        career_period: '2001–Present',
        height: '5\'11"',
        weight_lbs: 190,
        hometown: 'Bray, County Wicklow, Ireland',
        nationality: 'Irish',
        wrestling_style: 'Precision Striker / Aerial Tactician',
        alignment: 'Heel',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2001,
        debut_date: '2001-11-23',
        last_match_date: null,
        early_career:
          'Trained by NWA UK Hammerlock and co-founded NWA Ireland before becoming an iconic three-time IWGP Junior Heavyweight Champion and founding leader of Bullet Club in NJPW.',
        pro_debut:
          'Made his NWA UK Hammerlock debut on November 23, 2001 before ascending into international main-event stardom.',
        career_highlights:
          'Defeated Seth Rollins at SummerSlam 2016 to become the inaugural WWE Universal Champion, reigned 292 days as NXT Champion, and anchored The Judgment Day across multi-time Undisputed Tag title runs.',
        major_achievements:
          'Inaugural WWE Universal Champion, 2x NXT Champion, 2x Intercontinental Champion, 1x United States Champion, 4x World/WWE Tag Team Champion, 3x IWGP Junior Heavyweight Champion, Grand Slam Champion.',
        retirement_status:
          'Active WWE Raw headliner.',
        entrance_theme_title: 'Finn Bálor Entrance Theme',
        entrance_theme_url: '/audio/male/finn-balor.aac',
        bio: 'Bray technician and Bullet Club founder who became the first-ever WWE Universal Champion and a modern Grand Slam titleholder.',
        finisher: 'Coup de Grâce / 1916',
        signature_moves: ['Sling Blade', 'Shotgun Dropkick', 'Overhead Kick'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#DC2626',
        archetype: 'highflyer',
        image_url: '/images/wrestlers/male/finn-balor.svg',
        banner_image_url: '/images/events/montreal-clash-1997.svg',
        featured: false,
        source_references:
          'Wikipedia: Finn Bálor; Cagematch.net Fergal Devitt archive (2001-11-23 debut & active WWE roster)',
        milestones: [
          {
            milestone_date: '2001-11-23',
            title: 'NWA UK Hammerlock Debut',
            description: 'Made his earliest verified pro ring debut at age 20.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2016-08-21',
            title: 'Inaugural Universal Champion at SummerSlam',
            description: 'Pinned Seth Rollins in Brooklyn to claim the newly minted Universal Championship.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'goldberg',
        name: 'Goldberg',
        full_name: 'William Scott Goldberg',
        moniker: 'The Icon / The Man',
        career_period: '1997–2025',
        height: '6\'4"',
        weight_lbs: 285,
        hometown: 'Tulsa, Oklahoma',
        nationality: 'American',
        wrestling_style: 'Explosive Knockout Powerhouse',
        alignment: 'Face',
        status: 'Hall of Fame',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['attitude-warfare'],
        debut_year: 1997,
        debut_date: '1997-06-23',
        last_match_date: '2025-07-12',
        early_career:
          'Former University of Georgia defensive tackle and NFL veteran who trained at the WCW Power Plant under Buddy Lee Parker and Jody Hamilton.',
        pro_debut:
          'Wrestled an untelevised WCW Nitro dark match on June 23, 1997 before scoring his iconic televised debut victory over Hugh Morrus on September 22, 1997.',
        career_highlights:
          'Compiled a legendary undefeated WCW streak culminating in pinning Hollywood Hulk Hogan at the Georgia Dome on July 6, 1998 for the WCW World Heavyweight Championship, later winning WWE’s World Heavyweight and two Universal Championships.',
        major_achievements:
          '1x WCW World Heavyweight Champion, 1x WWE World Heavyweight Champion, 2x WWE Universal Champion, 2x WCW United States Champion, WCW Tag Team Champion, Hall of Fame Class of 2018.',
        retirement_status:
          'Completed his official retirement match challenging Gunther for the World Heavyweight Championship on July 12, 2025 at Saturday Night’s Main Event in Atlanta.',
        entrance_theme_title: 'Goldberg Entrance Theme',
        entrance_theme_url: '/audio/male/gold-berg.mp3',
        bio: 'Monday Night Wars phenomenon whose explosive Spear and Jackhammer forged WCW’s most famous undefeated streak and multiple World titles.',
        finisher: 'Jackhammer / Spear',
        signature_moves: ['Gorilla Press Slam', 'Pumphandle Fallaway Slam', 'Superkick'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#F59E0B',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/male/goldberg.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Goldberg (wrestler); Cagematch.net (1997-06-23 WCW dark debut & 2025-07-12 Saturday Night Main Event)',
        milestones: [
          {
            milestone_date: '1997-06-23',
            title: 'WCW Nitro Dark Match Debut',
            description: 'Defeated Buddy Lee Parker as Bill Gold prior to his September 22 televised streak launch.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '1998-07-06',
            title: 'Georgia Dome WCW World Title Victory',
            description: 'Pinned Hollywood Hulk Hogan in front of over 41,000 fans in Atlanta.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2025-07-12',
            title: "Saturday Night's Main Event Farewell Match",
            description: 'Challenged Gunther in Atlanta in his official final match.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'john-morrison',
        name: 'John Morrison',
        full_name: 'John Randall Hennigan',
        moniker: 'The Shaman of Sexy / Johnny Nitro',
        career_period: '2003–Present',
        height: '6\'1"',
        weight_lbs: 215,
        hometown: 'Los Angeles, California',
        nationality: 'American',
        wrestling_style: 'Parkour Aerial Specialist',
        alignment: 'Tweener',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['ruthless-iron-era'],
        debut_year: 2003,
        debut_date: '2003-01-25',
        last_match_date: null,
        early_career:
          'Co-winner of WWE Tough Enough III before training inside Ohio Valley Wrestling (OVW) in early 2003 and partnering with Joey Mercury and Melina in MNM.',
        pro_debut:
          'Entered OVW ring competition in January 2003 before breaking out on SmackDown and ECW.',
        career_highlights:
          'Captured the ECW World Championship at Vengeance 2007, reigned as a three-time Intercontinental Champion, and became a multi-promotion World Champion in Lucha Underground (Johnny Mundo) and Impact Wrestling (Johnny Impact).',
        major_achievements:
          '1x ECW World Champion, 1x Impact World Champion, 1x Lucha Underground Champion, 1x AAA Mega Champion, 3x Intercontinental Champion, 5x WWE/World Tag Team Champion.',
        retirement_status:
          'Active competitor across AEW and Ring of Honor as Johnny TV.',
        entrance_theme_title: 'John Morrison Entrance Theme',
        entrance_theme_url: '/audio/male/john-morrison.mp3',
        bio: 'Los Angeles parkour stylist and multi-brand World Champion acclaimed for split-legged Starship Pain corkscrews and highlight-reel ladder stunts.',
        finisher: 'Starship Pain / Moonlight Drive',
        signature_moves: ['Flying Chuck Kick', 'Standing Shooting Star Press', 'C4'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#06B6D4',
        archetype: 'highflyer',
        image_url: '/images/wrestlers/male/john-morrison.svg',
        banner_image_url: '/images/events/backlash-2000.svg',
        featured: false,
        source_references:
          'Wikipedia: John Morrison (wrestler); Cagematch.net John Hennigan match log (Jan 2003 OVW debut & active AEW/ROH)',
        milestones: [
          {
            milestone_date: '2003-01-25',
            title: 'OVW Developmental Debut',
            description: 'Began in-ring OVW competition immediately after Tough Enough III.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2007-06-24',
            title: 'ECW World Championship at Vengeance',
            description: 'Pinned CM Punk in Houston to capture the ECW World Championship.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'kevin-owens',
        name: 'Kevin Owens',
        full_name: 'Kevin Yanick Steen',
        moniker: 'The Prizefighter',
        career_period: '2000–Present',
        height: '6\'0"',
        weight_lbs: 266,
        hometown: 'Marieville, Quebec, Canada',
        nationality: 'Canadian',
        wrestling_style: 'Hard-Hitting Brawler / High-Risk Heavyweight',
        alignment: 'Tweener',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2000,
        debut_date: '2000-05-07',
        last_match_date: null,
        early_career:
          'Trained by Serge Jodoin and Jacques Rougeau in Quebec, making his pro debut on his 16th birthday before becoming PWG and ROH World Champion as Kevin Steen.',
        pro_debut:
          'Debuted on May 7, 2000 in Quebec before famously defeating John Cena clean in his WWE main-roster PPV debut at Elimination Chamber 2015.',
        career_highlights:
          'Captured the WWE Universal Championship in August 2016, defeated Stone Cold Steve Austin’s longtime ally rivalries by headlining WrestleMania 38 Night 1 against Austin himself, and headlined WrestleMania 39 winning Undisputed Tag gold with Sami Zayn.',
        major_achievements:
          '1x WWE Universal Champion, 1x NXT Champion, 2x Intercontinental Champion, 3x United States Champion, Undisputed WWE Tag Team Champion, 1x ROH World Champion.',
        retirement_status:
          'Active main-event WWE SmackDown competitor.',
        entrance_theme_title: 'Kevin Owens Entrance Theme',
        entrance_theme_url: '/audio/male/kevin-owens.mp3',
        bio: 'Marieville prizefighter who debuted at age 16, headlined consecutive WrestleMania Night 1 main events, and faced Stone Cold Steve Austin at WrestleMania 38.',
        finisher: 'Stunner / Pop-up Powerbomb',
        signature_moves: ['Package Piledriver', 'Cannonball Senton', 'Frog Splash'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#EF4444',
        archetype: 'brawler',
        image_url: '/images/wrestlers/male/kevin-owens.svg',
        banner_image_url: '/images/events/montreal-clash-1997.svg',
        featured: false,
        source_references:
          'Wikipedia: Kevin Owens; Cagematch.net Kevin Steen archive (2000-05-07 debut & active WWE roster)',
        milestones: [
          {
            milestone_date: '2000-05-07',
            title: 'Quebec Pro Debut at Age 16',
            description: 'Made his official in-ring debut on his 16th birthday in Quebec.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2016-08-29',
            title: 'WWE Universal Championship on Raw',
            description: 'Won a four-way elimination match in Houston for the Universal Championship.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2022-04-02',
            title: 'WrestleMania 38 Main Event vs. Stone Cold',
            description: 'Faced Stone Cold Steve Austin in Dallas in a No Holds Barred WrestleMania Night 1 main event.',
            milestone_type: 'Immortal Moment',
          },
        ],
      },
      {
        slug: 'kofi-kingston',
        name: 'Kofi Kingston',
        full_name: 'Kofi Nahaje Sarkodie-Mensah',
        moniker: 'The Dreadlocked Dynamo',
        career_period: '2006–Present',
        height: '6\'0"',
        weight_lbs: 212,
        hometown: 'Kumasi, Ghana',
        nationality: 'Ghanaian / American',
        wrestling_style: 'Acrobatic Striker',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2006,
        debut_date: '2006-02-24',
        last_match_date: null,
        early_career:
          'Graduated from Boston College and trained under Mike Hollow and Killer Kowalski’s school in New England, wrestling in Chaotic Wrestling before signing with WWE in 2006.',
        pro_debut:
          'Stepped into Chaotic Wrestling competition in early 2006 before becoming famous for gravity-defying Royal Rumble saves and KofiMania.',
        career_highlights:
          'Co-founded The New Day (winning a record 483-day Raw Tag Team title reign and 12 total WWE tag reigns) and defeated Daniel Bryan at WrestleMania 35 to win the WWE Championship.',
        major_achievements:
          '1x WWE Champion (KofiMania WrestleMania 35), 4x Intercontinental Champion, 3x United States Champion, 15x Tag Team Champion, Grand Slam Champion.',
        retirement_status:
          'Continues active competition after nearly two decades of main-roster excellence.',
        entrance_theme_title: 'Kofi Kingston Entrance Theme',
        entrance_theme_url: '/audio/male/kofi-kingston.aac',
        bio: 'First African-born WWE Champion whose acrobatic Royal Rumble survival stunts and WrestleMania 35 KofiMania triumph cemented his Grand Slam legacy.',
        finisher: 'Trouble in Paradise / S.O.S.',
        signature_moves: ['Boom Drop', 'Springboard Crossbody', 'Pendulum Kick'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#16A34A',
        archetype: 'highflyer',
        image_url: '/images/wrestlers/male/kofi-kingston.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Kofi Kingston; Cagematch.net Chaotic Wrestling 2006 debut & WrestleMania 35 KofiMania record',
        milestones: [
          {
            milestone_date: '2006-02-24',
            title: 'Chaotic Wrestling Debut',
            description: 'Began official competition in New England under Killer Kowalski’s school.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2019-04-07',
            title: 'KofiMania WWE Championship Win',
            description: 'Pinned Daniel Bryan at WrestleMania 35 in East Rutherford after an 11-year climb.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'matt-hardy',
        name: 'Matt Hardy',
        full_name: 'Matthew Moore Hardy',
        moniker: 'Broken Matt Hardy / Version 1',
        career_period: '1992–Present',
        height: '6\'2"',
        weight_lbs: 236,
        hometown: 'Cameron, North Carolina',
        nationality: 'American',
        wrestling_style: 'Tactical Daredevil / Tag Specialist',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['attitude-warfare'],
        debut_year: 1992,
        debut_date: '1992-10-15',
        last_match_date: null,
        early_career:
          'Founded OMEGA in North Carolina alongside Jeff Hardy and Gregory Helms before revolutionizing tag-team ladder and TLC bouts in the Attitude Era.',
        pro_debut:
          'Made his documented in-ring debut on October 15, 1992 prior to forging one of the most decorated tag teams in history.',
        career_highlights:
          'Helped invent Tables, Ladders & Chairs (TLC) matches with Edge & Christian and The Dudley Boyz, captured the ECW World Championship and TNA World Heavyweight Championship, and pioneered "Broken" cinematic wrestling.',
        major_achievements:
          '1x ECW World Champion, 2x TNA World Heavyweight Champion, 14x Tag Team Champion across WWF/WWE, TNA & ROH, 1x United States Champion, 1x Cruiserweight Champion.',
        retirement_status:
          'Active international competitor alongside brother Jeff Hardy in TNA Wrestling.',
        entrance_theme_title: 'Matt Hardy Entrance Theme',
        entrance_theme_url: '/audio/male/matt-hardy.mp3',
        bio: 'Attitude Era TLC pioneer and creative visionary behind Version 1 and Broken Matt Hardy across over 30 years in the ring.',
        finisher: 'Twist of Fate / Side Effect',
        signature_moves: ['Diving Leg Drop', 'Moonsault', 'Splash Mountain'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#2563EB',
        archetype: 'hardcore',
        image_url: '/images/wrestlers/male/matt-hardy.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Matt Hardy; Cagematch.net Matthew Hardy archive (1992-10-15 debut & active TNA record)',
        milestones: [
          {
            milestone_date: '1992-10-15',
            title: 'Independent Circuit Debut',
            description: 'Stepped into official competition in October 1992.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2008-09-07',
            title: 'ECW Championship Scramble Victory',
            description: 'Won the ECW Championship at Unforgiven 2008 in Cleveland.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'roman-reigns',
        name: 'Roman Reigns',
        full_name: 'Leati Joseph Anoa’i',
        moniker: 'The Tribal Chief / OTC',
        career_period: '2010–Present',
        height: '6\'3"',
        weight_lbs: 265,
        hometown: 'Pensacola, Florida',
        nationality: 'American',
        wrestling_style: 'Heavyweight Strike & Submission Tactician',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2010,
        debut_date: '2010-08-19',
        last_match_date: null,
        early_career:
          'All-ACC defensive tackle at Georgia Tech and proud member of the Anoa’i Samoan wrestling dynasty who entered Florida Championship Wrestling (FCW) in 2010.',
        pro_debut:
          'Wrestled his FCW developmental debut as Leakee on August 19, 2010 before dominating alongside The Shield and launching The Bloodline.',
        career_highlights:
          'Headlined a record-shattering number of WrestleMania events, held the Universal Championship for a historic 1,316 days, unified the WWE and Universal titles at WrestleMania 38, and anchored WWE’s modern boom.',
        major_achievements:
          '4x WWE Champion, 2x Universal Champion (1,316-day historic reign), 1x Intercontinental Champion, 1x United States Champion, WWE Tag Team Champion, 2015 Royal Rumble Winner, Grand Slam Champion.',
        retirement_status:
          'Active flagship headliner of WWE.',
        entrance_theme_title: 'Roman Reigns Entrance Theme',
        entrance_theme_url: '/audio/male/roman-reigns.mp3',
        bio: 'Head of The Table and Bloodline architect whose historic 1,316-day championship reign and WrestleMania main events defined modern wrestling.',
        finisher: 'Spear / Guillotine Choke',
        signature_moves: ['Superman Punch', 'Drive-By Dropkick', 'Samoan Drop'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#DC2626',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/male/roman-reigns.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Roman Reigns; Cagematch.net (2010-08-19 FCW debut & 1,316-day Universal title reign)',
        milestones: [
          {
            milestone_date: '2010-08-19',
            title: 'FCW Developmental Debut',
            description: 'Made his official pro debut in Florida Championship Wrestling.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2020-08-30',
            title: '1,316-Day Universal Title Reign Begins',
            description: 'Won the Universal Championship at Payback 2020 alongside Paul Heyman.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'ryback',
        name: 'Ryback',
        full_name: 'Ryan Allen Reeves',
        moniker: 'The Big Guy',
        career_period: '2005–2016',
        height: '6\'3"',
        weight_lbs: 291,
        hometown: 'Las Vegas, Nevada',
        nationality: 'American',
        wrestling_style: 'Powerhouse Brawler',
        alignment: 'Face',
        status: 'Retired',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2005,
        debut_date: '2005-09-01',
        last_match_date: '2016-08-25',
        early_career:
          'Reached the finals of WWE Tough Enough 4 in 2004 before training in Deep South Wrestling (DSW), Ohio Valley Wrestling, and FCW.',
        pro_debut:
          'Made his developmental DSW debut in September 2005 prior to appearing in The Nexus (Skip Sheffield) and erupting as Ryback in 2012.',
        career_highlights:
          'Earned massive crowd reactions chanting "Feed Me More" during an undefeated 2012 singles surge leading to WWE Championship Hell in a Cell main events, and won the 2015 Elimination Chamber match for the Intercontinental Championship.',
        major_achievements:
          '1x WWE Intercontinental Champion (Elimination Chamber 2015), 2012 Slammy Award Winner for Newcomer of the Year.',
        retirement_status:
          'Competed in his final recorded independent match in August 2016 before stepping away from active wrestling.',
        entrance_theme_title: 'Ryback Entrance Theme',
        entrance_theme_url: '/audio/male/ryback.aac',
        bio: 'Las Vegas powerhouse who electrified arenas with "Feed Me More" intensity, the Meat Hook Clothesline, and his 2015 Elimination Chamber Intercontinental title win.',
        finisher: 'Shell Shocked / Meat Hook Clothesline',
        signature_moves: ['Backpack Stunner', 'Spinebuster', 'Military Press Slam'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#EA580C',
        archetype: 'powerhouse',
        image_url: '/images/wrestlers/male/ryback.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        source_references:
          'Wikipedia: Ryback; Cagematch.net & SmackDown Hotel (Sept 2005 DSW debut & Aug 2016 final bout)',
        milestones: [
          {
            milestone_date: '2005-09-01',
            title: 'DSW Developmental Debut',
            description: 'Entered WWE developmental ring competition in Deep South Wrestling.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2015-05-31',
            title: 'Intercontinental Championship in Elimination Chamber',
            description: 'Won the vacant Intercontinental Championship in Corpus Christi, Texas.',
            milestone_type: 'Championship',
          },
          {
            milestone_date: '2016-08-25',
            title: 'Final Independent Match',
            description: 'Stepped away from active competition following August 2016 appearances.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'sami-zayn',
        name: 'Sami Zayn',
        full_name: 'Rami Sebei',
        moniker: 'The Underdog from the Underground',
        career_period: '2002–Present',
        height: '6\'1"',
        weight_lbs: 212,
        hometown: 'Montreal, Quebec, Canada',
        nationality: 'Canadian',
        wrestling_style: 'Resilient Technical Highflyer',
        alignment: 'Face',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2002,
        debut_date: '2002-03-01',
        last_match_date: null,
        early_career:
          'Trained in Montreal under Savio Vega and Jerry Tuite, earning global acclaim as masked El Generico across PWG, ROH, DDT, and CHIKARA before joining NXT in 2013.',
        pro_debut:
          'Debuted on March 1, 2002 in Quebec before developing one of wrestling’s most beloved underdog stories in NXT and WWE.',
        career_highlights:
          'Won the NXT Championship at TakeOver R Evolution, captured four Intercontinental Championships, anchored The Bloodline’s acclaimed 2022–2023 saga, teamed with Kevin Owens to win the Undisputed Tag titles in WrestleMania 39’s Night 1 main event, and ended Gunther’s 666-day IC reign at WrestleMania XL.',
        major_achievements:
          '4x WWE Intercontinental Champion, 1x NXT Champion, Undisputed WWE Tag Team Champion, 2x ROH World Tag Team Champion.',
        retirement_status:
          'Active WWE SmackDown headliner.',
        entrance_theme_title: 'Sami Zayn Entrance Theme',
        entrance_theme_url: '/audio/male/sami-zayn.aac',
        bio: 'Montreal heart-and-soul technician whose Bloodline storyline, WrestleMania 39 main event triumph, and WrestleMania XL Helluva Kick victory etched him into history.',
        finisher: 'Helluva Kick / Blue Thunder Bomb',
        signature_moves: ['Exploder Suplex into Turnbuckle', 'Tornado DDT through Turnbuckles', 'Koji Clutch'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#EA580C',
        archetype: 'technician',
        image_url: '/images/wrestlers/male/sami-zayn.svg',
        banner_image_url: '/images/events/montreal-clash-1997.svg',
        featured: false,
        source_references:
          'Wikipedia: Sami Zayn; Cagematch.net Rami Sebei archive (2002-03-01 debut & active WWE roster)',
        milestones: [
          {
            milestone_date: '2002-03-01',
            title: 'Quebec Independent Debut',
            description: 'Made his earliest verified pro ring match before adopting the El Generico persona.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2023-04-01',
            title: 'WrestleMania 39 Tag Team Main Event',
            description: 'Teamed with Kevin Owens to defeat The Usos at SoFi Stadium.',
            milestone_type: 'Immortal Moment',
          },
        ],
      },
      {
        slug: 'seth-rollins',
        name: 'Seth Rollins',
        full_name: 'Colby Daniel Lopez',
        moniker: 'The Visionary / The Architect',
        career_period: '2005–Present',
        height: '6\'1"',
        weight_lbs: 217,
        hometown: 'Davenport, Iowa',
        nationality: 'American',
        wrestling_style: 'Hybrid Striker / Tactician',
        alignment: 'Tweener',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2005,
        debut_date: '2005-01-14',
        last_match_date: null,
        early_career:
          'Trained under Danny Daniels in Chicago and wrestled worldwide as Tyler Black (winning the ROH World Championship) before becoming the inaugural NXT Champion.',
        pro_debut:
          'Stepped into independent Midwest competition in early 2005 before architecting The Shield’s dominant 2012 debut.',
        career_highlights:
          'Executed the "Heist of the Century" by cashing in Money in the Bank during the WrestleMania 31 main event, defeated Brock Lesnar twice at WrestleMania 35 & SummerSlam 2019, and became the inaugural World Heavyweight Champion in 2023.',
        major_achievements:
          '2x WWE Champion, 2x Universal Champion, Inaugural 2023 World Heavyweight Champion, Inaugural NXT Champion, 2x Intercontinental Champion, 2x US Champion, 6x Tag Team Champion, 2019 Royal Rumble Winner, 2014 Money in the Bank Winner, Grand Slam Champion.',
        retirement_status:
          'Active WWE Raw standard-bearer.',
        entrance_theme_title: 'Seth Rollins Entrance Theme',
        entrance_theme_url: '/audio/male/seth-rollins.mp3',
        bio: 'Davenport architect of The Shield and Heist of the Century cash-in icon with five WWE World Championships and Grand Slam immortality.',
        finisher: 'Stomp (Curb Stomp) / Pedigree',
        signature_moves: ['Superplex into Falcon Arrow', 'Ripcord Knee', 'Phoenix Splash'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#D4AF37',
        archetype: 'technician',
        image_url: '/images/wrestlers/male/seth-rollins.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: Seth Rollins; Cagematch.net Colby Lopez archive (2005 Midwest debut & active WWE Raw roster)',
        milestones: [
          {
            milestone_date: '2005-01-14',
            title: 'Midwest Independent Debut',
            description: 'Began official competition as Gixx and Tyler Black prior to ROH World Championship success.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2015-03-29',
            title: 'Heist of the Century at WrestleMania 31',
            description: 'Cashed in Money in the Bank during Lesnar vs. Reigns in Santa Clara to win the WWE Title.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'shane-mcmahon',
        name: 'Shane McMahon',
        full_name: 'Shane Brandon McMahon',
        moniker: "Shane O'Mac",
        career_period: '1998–2023',
        height: '6\'2"',
        weight_lbs: 230,
        hometown: 'Greenwich, Connecticut',
        nationality: 'American',
        wrestling_style: 'High-Risk Stunt Brawler',
        alignment: 'Tweener',
        status: 'Legend',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['attitude-warfare'],
        debut_year: 1998,
        debut_date: '1998-11-15',
        last_match_date: '2023-04-02',
        early_career:
          'Worked behind the scenes from refereeing and production in the early 1990s before stepping between the ropes as a fearless Attitude Era stunt competitor.',
        pro_debut:
          'Began active championship/in-ring competition in late 1998 around Survivor Series 1998 before captivating arenas with towering Titantron and cage plunges.',
        career_highlights:
          'Dived from atop Hell in a Cell at WrestleMania 32 and King of the Ring 2001’s Street Fight vs. Kurt Angle, won the European and Hardcore titles, and captured the Tag Team Championships with The Miz.',
        major_achievements:
          '1x WWF European Champion, 1x WWF Hardcore Champion, 1x SmackDown Tag Team Champion, 2018 WWE World Cup Winner.',
        retirement_status:
          'Competed most recently in an impromptu WrestleMania 39 match on April 2, 2023 before tearing his quad mid-bout.',
        entrance_theme_title: 'Shane McMahon Entrance Theme',
        entrance_theme_url: '/audio/male/shane-mcmahon.aac',
        bio: 'Fearless Attitude Era risk-taker immortalized by glass-shattering slams with Kurt Angle and death-defying dives off the Hell in a Cell roof.',
        finisher: 'Coast-to-Coast / Leap of Faith (Elbow Drop)',
        signature_moves: ['Shuffle Jab Flurry', 'Shooting Star Press', 'Triangle Choke'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#10B981',
        archetype: 'hardcore',
        image_url: '/images/wrestlers/male/shane-mcmahon.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        source_references:
          'Wikipedia: Shane McMahon; Cagematch.net (1998-11-15 Survivor Series run & 2023-04-02 WrestleMania 39)',
        milestones: [
          {
            milestone_date: '1998-11-15',
            title: 'Attitude Era Ring Transition',
            description: 'Stepped into major Attitude Era storyline matches following years as referee & broadcaster.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2001-06-24',
            title: 'King of the Ring Street Fight vs. Kurt Angle',
            description: 'Delivered one of the most grueling Attitude Era brawls in East Rutherford.',
            milestone_type: 'Immortal Moment',
          },
          {
            milestone_date: '2023-04-02',
            title: 'WrestleMania 39 Impromptu Appearance',
            description: 'Faced The Miz at SoFi Stadium prior to a quad injury.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'sin-kara',
        name: 'Sin Cara',
        full_name: 'Jorge Arias / Luis Ignacio Urive',
        moniker: 'The International Sensation / Cinta de Oro',
        career_period: '2011–Present',
        height: '5\'8"',
        weight_lbs: 198,
        hometown: 'Mexico City / El Paso',
        nationality: 'Mexican / American',
        wrestling_style: 'Lucha Libre Aerialist',
        alignment: 'Face',
        status: 'Active',
        division: 'Cruiserweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2011,
        debut_date: '2011-03-25',
        last_match_date: null,
        early_career:
          'Launched in Mexico City on February 24, 2011 by WWE, the masked Sin Cara persona bridged iconic Mexican lucha traditions of Luis Urive (Místico) and Jorge Arias (Hunico / Cinta de Oro).',
        pro_debut:
          'Debuted as Sin Cara in March/April 2011 under mysterious spotlight lighting before Jorge Arias carried the mask full-time from late 2013 onward.',
        career_highlights:
          'Won the NXT Tag Team Championship alongside Kalisto as The Lucha Dragons at NXT TakeOver: Fatal 4-Way and dazzled arenas with ladder match and WrestleMania aerial innovations.',
        major_achievements:
          '1x NXT Tag Team Champion (The Lucha Dragons), Multiple-Time Mexican & Indie Tag/Heavyweight Champion as Místico / Cinta de Oro.',
        retirement_status:
          'Both performers remain active icons in international lucha libre today (Místico in CMLL and Cinta de Oro across AAA/independents).',
        entrance_theme_title: 'Sin Cara Entrance Theme',
        entrance_theme_url: '/audio/male/sin-kara.mp3',
        bio: 'Masked international lucha libre sensation uniting lightning-fast springboard armdrags, La Mística, and The Lucha Dragons tag championship gold.',
        finisher: 'La Mística / Fallen Star (Swanton)',
        signature_moves: ['Springboard Moonsault', 'Handspring Back Elbow', 'Suicide Dive'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#2563EB',
        archetype: 'highflyer',
        image_url: '/images/wrestlers/male/sin-kara.svg',
        banner_image_url: '/images/events/backlash-2000.svg',
        featured: false,
        source_references:
          'Wikipedia: Sin Cara; Cagematch.net Sin Cara persona history (March 2011 WWE launch & NXT Tag title)',
        milestones: [
          {
            milestone_date: '2011-03-25',
            title: 'Sin Cara WWE Persona Launch',
            description: 'Made his first WWE ring appearances following the Mexico City unveiling.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2014-09-11',
            title: 'NXT Tag Team Championship Victory',
            description: 'Captured the NXT Tag Team Titles with Kalisto at TakeOver: Fatal 4-Way.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'the-miz',
        name: 'The Miz',
        full_name: 'Michael Gregory Mizanin',
        moniker: 'The A-Lister / The Must-See Superstar',
        career_period: '2003–Present',
        height: '6\'2"',
        weight_lbs: 221,
        hometown: 'Cleveland, Ohio',
        nationality: 'American',
        wrestling_style: 'Opportunistic All-Rounder',
        alignment: 'Tweener',
        status: 'Active',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2003,
        debut_date: '2003-08-01',
        last_match_date: null,
        early_career:
          'Rose from MTV reality stardom to Ultimate Pro Wrestling (UPW) on August 1, 2003 and Tough Enough Season 4 before becoming Deep South Wrestling Heavyweight Champion.',
        pro_debut:
          'Began wrestling in Ultimate Pro Wrestling on August 1, 2003 and fought his way from skepticism into a WrestleMania headliner.',
        career_highlights:
          'Defeated John Cena in the WrestleMania XXVII main event to retain the WWE Championship, elevated the Intercontinental Title across eight reigns, won Money in the Bank twice, and became the only two-time WWE Grand Slam Champion.',
        major_achievements:
          '2x WWE Champion, 8x Intercontinental Champion, 2x United States Champion, 9x Tag Team Champion, Only 2x WWE Grand Slam Champion, 2x Money in the Bank Winner.',
        retirement_status:
          'Active WWE veteran and longtime Raw/SmackDown fixture.',
        entrance_theme_title: 'The Miz Entrance Theme',
        entrance_theme_url: '/audio/male/the-miz.mp3',
        bio: 'Cleveland A-Lister and wrestling’s first two-time WWE Grand Slam Champion who silenced critics by pinning John Cena in the main event of WrestleMania XXVII.',
        finisher: 'Skull-Crushing Finale / Figure-Four Leglock',
        signature_moves: ['Awesome Clothesline', 'Snap DDT', 'Danielson/Yes Kicks'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#D97706',
        archetype: 'showman',
        image_url: '/images/wrestlers/male/the-miz.svg',
        banner_image_url: '/images/events/grand-spectacle-17.svg',
        featured: false,
        source_references:
          'Wikipedia: The Miz; Cagematch.net Mike Mizanin archive (2003-08-01 UPW debut & active WWE career)',
        milestones: [
          {
            milestone_date: '2003-08-01',
            title: 'UPW Pro Wrestling Debut',
            description: 'Stepped into Ultimate Pro Wrestling in California prior to Tough Enough Season 4.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2011-04-03',
            title: 'WrestleMania XXVII Main Event Victory',
            description: 'Pinned John Cena in Atlanta to retain the WWE Championship.',
            milestone_type: 'Championship',
          },
        ],
      },
      {
        slug: 'vince-mcmahon',
        name: 'Vince McMahon',
        full_name: 'Vincent Kennedy McMahon',
        moniker: 'Mr. McMahon',
        career_period: '1998–2022',
        height: '6\'2"',
        weight_lbs: 248,
        hometown: 'Greenwich, Connecticut',
        nationality: 'American',
        wrestling_style: 'Ruthless Brawler / Authority Heel',
        alignment: 'Heel',
        status: 'Legend',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['attitude-warfare'],
        debut_year: 1998,
        debut_date: '1998-04-13',
        last_match_date: '2022-04-03',
        early_career:
          'Third-generation promoter and longtime announcer who transformed into the tyrannical "Mr. McMahon" on-screen villain opposite Stone Cold Steve Austin after Survivor Series 1997.',
        pro_debut:
          'Stepped into his first official WWF match against Stone Cold Steve Austin on the April 13, 1998 episode of Monday Night Raw.',
        career_highlights:
          'Won the 1999 Royal Rumble, briefly captured the WWF Championship and ECW World Championship, battled Shawn Michaels at WrestleMania 22 and Hulk Hogan at WrestleMania XIX, and defined the Austin vs. McMahon boom.',
        major_achievements:
          '1x WWF Champion (1999), 1x ECW World Champion (2007), 1999 Royal Rumble Winner.',
        retirement_status:
          'Competed in his final impromptu match at WrestleMania 38 on April 3, 2022 against Pat McAfee before retiring from WWE.',
        entrance_theme_title: 'Vince McMahon Entrance Theme',
        entrance_theme_url: '/audio/male/vince-mcmahon.aac',
        bio: 'The tyrannical "Mr. McMahon" authority heel whose fierce 1998–1999 feud with Stone Cold Steve Austin ignited Monday Night Raw’s highest-rated era.',
        finisher: 'No Chance Stunner / Steel Chair Shot',
        signature_moves: ['Steel Cage Drop', 'Running Clothesline', 'Trash Can Lid Smash'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#991B1B',
        archetype: 'brawler',
        image_url: '/images/wrestlers/male/vince-mcmahon.svg',
        banner_image_url: '/images/events/steel-cage-1998.svg',
        featured: false,
        source_references:
          'Wikipedia: Vince McMahon; Cagematch.net (1998-04-13 Raw debut vs. Austin & 2022-04-03 WrestleMania 38)',
        milestones: [
          {
            milestone_date: '1998-04-13',
            title: 'Raw In-Ring Match vs. Stone Cold Steve Austin',
            description: 'Made his in-ring debut on Raw (ending in a no-contest via Dude Love interference).',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '1999-01-24',
            title: '1999 Royal Rumble Victory',
            description: 'Last eliminated Stone Cold Steve Austin to win the 1999 Royal Rumble.',
            milestone_type: 'Career Milestone',
          },
          {
            milestone_date: '2022-04-03',
            title: 'WrestleMania 38 Match vs. Pat McAfee',
            description: 'Wrestled his final recorded bout in Arlington, Texas.',
            milestone_type: 'Latest Match',
          },
        ],
      },
      {
        slug: 'wade-barrett',
        name: 'Wade Barrett',
        full_name: 'Stuart Alexander Bennett',
        moniker: 'Bad News Barrett / King Barrett',
        career_period: '2004–2016',
        height: '6\'7"',
        weight_lbs: 246,
        hometown: 'Preston, England',
        nationality: 'British',
        wrestling_style: 'Bare-Knuckle Power Brawler',
        alignment: 'Heel',
        status: 'Retired',
        division: 'Heavyweight',
        gender: 'Male',
        era_id: eraMap['modern-global-era'],
        debut_year: 2004,
        debut_date: '2004-06-15',
        last_match_date: '2016-05-01',
        early_career:
          'Former bare-knuckle boxer who trained under Jon Richie and Al Snow before winning NXT Season 1 and leading The Nexus invasion on Monday Night Raw.',
        pro_debut:
          'Debuted as Stu Sanders in an NWA UK Hammerlock battle royal in June 2004 before rising across Europe, FCW, and WWE.',
        career_highlights:
          'Led The Nexus in one of Raw’s most shocking 2010 invasions, captured the Intercontinental Championship five times, and won the 2015 King of the Ring tournament.',
        major_achievements:
          '5x WWE Intercontinental Champion, 2015 King of the Ring Winner, NXT Season 1 Winner.',
        retirement_status:
          'Concluded active WWE in-ring duties in May 2016 before becoming a premier WWE Raw/SmackDown color commentator.',
        entrance_theme_title: 'Wade Barrett Entrance Theme',
        entrance_theme_url: '/audio/male/wade-barrett.aac',
        bio: 'Preston bare-knuckle brawler, Nexus leader, and five-time Intercontinental Champion renowned for the Bull Hammer elbow and "Bad News" mic work.',
        finisher: 'Bull Hammer / Wasteland',
        signature_moves: ['Winds of Change', 'Big Boot', 'Pumphandle Slam'],
        wins: 0,
        losses: 0,
        draws: 0,
        accent_color: '#B91C1C',
        archetype: 'brawler',
        image_url: '/images/wrestlers/male/wade-barrett.svg',
        banner_image_url: '/images/events/montreal-clash-1997.svg',
        featured: false,
        source_references:
          'Wikipedia: Wade Barrett; Cagematch.net Stu Bennett database (June 2004 UK debut & May 2016 final WWE stint)',
        milestones: [
          {
            milestone_date: '2004-06-15',
            title: 'NWA UK Hammerlock Debut',
            description: 'Competed in his first British battle royal as Stu Sanders.',
            milestone_type: 'Debut',
          },
          {
            milestone_date: '2015-04-28',
            title: '2015 King of the Ring Victory',
            description: 'Defeated Neville in Moline, Illinois to claim the King of the Ring crown.',
            milestone_type: 'Career Milestone',
          },
          {
            milestone_date: '2016-05-01',
            title: 'Final Active WWE Competition',
            description: 'Departed active WWE competition in May 2016 before transitioning into broadcast commentary.',
            milestone_type: 'Latest Match',
          },
        ],
      },
    ];

    const supMap = {};
    for (const s of superstarsData) {
      const resolvedGender = s.gender || (s.division === "Women's" ? 'Female' : 'Male');
      const res = await client.query(
        `INSERT INTO superstars
          (slug, name, full_name, moniker, career_period, height, weight_lbs, hometown, nationality,
           wrestling_style, alignment, status, division, gender, era_id, debut_year, debut_date, last_match_date,
           early_career, pro_debut, career_highlights, major_achievements, retirement_status,
           entrance_theme_title, entrance_theme_url, bio, finisher, signature_moves,
           wins, losses, draws, accent_color, archetype, image_url, banner_image_url, featured,
           source_references, verification_status, is_published)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29,$30,$31,$32,$33,$34,$35,$36,$37,'verified',TRUE)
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
           gender = EXCLUDED.gender,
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
          s.hometown, s.nationality, s.wrestling_style, s.alignment, s.status, s.division, resolvedGender,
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
      ...superstarsData
        .filter((s) => Boolean(s.entrance_theme_url))
        .map((s) => ({
          title: s.entrance_theme_title || `${s.name} Entrance Theme`,
          alt_text: `Entrance audio for ${s.name}`,
          public_url: s.entrance_theme_url,
          entity_type: 'superstar',
          is_licensed: true,
          license_notes: `Local ${(s.gender || (s.division === "Women's" ? 'Female' : 'Male')).toLowerCase()} division entrance audio track`,
        })),
    ];

    // Remove stale deleted .wav or flat pre-subfolder /audio/ and /images/wrestlers/ references from media_records
    await client.query(`
      DELETE FROM media_records
      WHERE (
        public_url LIKE '/audio/%'
        AND public_url NOT LIKE '/audio/male/%'
        AND public_url NOT LIKE '/audio/female/%'
      ) OR (
        public_url LIKE '/images/wrestlers/%'
        AND public_url NOT LIKE '/images/wrestlers/male/%'
        AND public_url NOT LIKE '/images/wrestlers/female/%'
      );
    `);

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
