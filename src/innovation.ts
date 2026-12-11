/**
 *------
 * BGA framework: © Gregory Isabelli <gisabelli@boardgamearena.com> & Emmanuel Colin <ecolin@boardgamearena.com>
 * Innovation implementation : © Jean Portemer <jportemer@gmail.com>
 *
 * This code has been produced on the BGA studio platform for use on http://boardgamearena.com.
 * See http://en.boardgamearena.com/#!doc/Studio for more information.
 * -----
 *
 * innovation.js/innovation.ts
 *
 * Innovation user interface script
 * 
 * In this file, you are describing the logic of your user interface, in JavaScript/TypeScript language.
 *
 */

declare const define: any;
declare const ebg: any;
declare const dojo: Dojo;

var jstpl_player_panel = '<div class="player_info">\
    <div class="simple_stats">\
        <span class="score_count" id="score_count_container_${player_id}">\
            <span id="score_count_${player_id}"></span>\
            <span class="square basic icon_score"></span>\
        </span>\
        <span class="hand_count" id="hand_count_container_${player_id}">\
            <span id="hand_count_${player_id}"></span>\
            <span class="square basic icon_hand"></span>\
        </span>\
        <span class="max_age_on_board" id="max_age_on_board_container_${player_id}">\
            <span id="max_age_on_board_${player_id}"></span>\
            <span class="square basic icon_age_indicator"></span>\
        </span>\
        <span class="forecast_count" id="forecast_count_container_${player_id}">\
            <span id="forecast_count_${player_id}"></span>\
            <span><i class="fa fa-lg fa-eye"></i></span>\
        </span>\
    </div>\
    <table class="ressource_table" id="ressources_${player_id}">\
        <tr id="symbols_${player_id}"></tr>\
        <tr id="ressource_counts_${player_id}"></tr>\
    </table>\
</div>';

var jstpl_ressource_icon = '<td><div id="ressource_icon_${player_id}_${icon}" class="ressource with_border ressource_${icon} square P icon_${icon}"></div></td>';

var jstpl_ressource_count = '<td><div id="ressource_count_${player_id}_${icon}" class="ressource with_border ressource_${icon}"></div></td>';

// @ts-ignore
BgaGame = /** @class */ (function () {
    function BgaGame() { }
    return BgaGame;
})();

class Innovation extends BgaGame {

    cards: Card[] = [];

    // Global variables of your user interface

    zone: any = {};
    counter: any = {};
    card_dimensions: { [layout: string]: { width: number, height: number } } = { // Dimensions in the CSS + 2
        "S recto": { "width": 33, "height": 47 },
        "S card": { "width": 47, "height": 33 },
        "M card": { "width": 182, "height": 126 },
        "L recto": { "width": 316, "height": 456 },
        "L card": { "width": 456, "height": 316 },
    };

    my_hand_padding = 5; // Must be consistent to what is declared in CSS

    overlap_for_unsplayed = 3;
    compact_overlap_for_splay = 3;
    expanded_overlap_for_splay = 52;

    HTML_class: Map<string, string> = new Map([
        ["my_hand", "M card"],
        ["opponent_hand", "S recto"],
        ["display", "M card"],
        ["museums", "M card"],
        ["deck", "S recto"],
        ["board", "M card"],
        ["forecast", "S recto"],
        ["my_forecast_verso", "M card"],
        ["score", "S recto"],
        ["my_score_verso", "M card"],
        ["safe", "S recto"],
        ["revealed", "M card"],
        ["relics", "S recto"],
        ["achievements", "S recto"],
        ["special_achievements", "S card"],
        ["available_museums", "S card"],
        ["junk", "S recto"],
    ]);

    num_cards_in_row: Map<string, number> = new Map([
        ["my_hand", -1], // Computed dynamically
        ["opponent_hand", -1], // Computed dynamically
        ["display", 1],
        ["museums", -1], // Computed dynamically
        ["deck", 15],
        ["board", -1], // Computed dynamically
        ["forecast", -1], // Computed dynamically
        ["my_forecast_verso", 3],
        ["score", -1], // Computed dynamically
        ["my_score_verso", 3],
        ["safe", -1], // Computed dynamically
        ["revealed", 1], // Computed dynamically
        ["relics", -1], // Computed dynamically
        ["achievements", -1], // Computed dynamically
        ["special_achievements", -1], // Computed dynamically
        ["available_museums", 5],
        ["junk", 1], // Computed dynamically
    ]);

    delta = {
        "my_hand": { "x": 189, "y": 133 }, // +7
        "opponent_hand": { "x": 35, "y": 49 },  // + 2
        "display": { "x": 189, "y": 133 }, // +7
        "museums": { "x": 189, "y": 133 }, // +7
        "deck": { "x": 3, "y": 3 },   // overlap
        "board": { "x": 0, "y": 0 },   // Computed dynamically
        "forecast": { "x": 35, "y": 49 },  // + 2
        "my_forecast_verso": { "x": 189, "y": 133 }, // +7
        "score": { "x": 35, "y": 49 },  // + 2
        "my_score_verso": { "x": 189, "y": 133 }, // +7
        "safe": { "x": 35, "y": 49 },  // + 2
        "revealed": { "x": 189, "y": 133 }, // +7,
        "achievements": { "x": 35, "y": 49 },  // + 2
        "available_museums": { "x": 35, "y": 49 },  // + 2
        "junk": { "x": 35, "y": 49 },  // + 2
    };

    incremental_id = 0;

    selected_card: Card | null = null;

    display_mode = true;
    view_full = false;

    card_browsing_window: dijit.Dialog | null = null;
    special_achievement_selection_window: dijit.Dialog | null = null;
    my_score_verso_window: dijit.Dialog | null = null;
    my_forecast_verso_window: dijit.Dialog | null = null;
    text_for_expanded_mode: string = '';
    text_for_compact_mode: string = '';
    text_for_view_normal: string = '';
    text_for_view_full: string = '';

    // Counters used to track progress of the Monument special achievement
    number_of_tucked_cards = 0;
    number_of_scored_cards = 0;

    arrows_for_expanded_mode = "&gt;&gt; &lt;&lt;"; // >> <<
    arrows_for_compact_mode = "&lt;&lt; &gt;&gt;"; // << >>
    number_of_splayed_piles = 0;

    players: Player[] = [];

    saved_HTML_cards = {};

    initializing = true;

    // Special flags used for Publication (3rd edition and earlier)
    publication_permuted_zone: Zone | null = null;
    publication_permutations_done: Array<{ 'position': number, 'delta': number }> | null = null;
    publication_original_items = null;

    // Special flag used when a selection has to be made within a stack
    color_pile = null;

    // Special flags to indicate that multiple colors must be chosen
    choose_two_colors = false;
    choose_three_colors = false;
    first_chosen_color = null;
    second_chosen_color = null;

    // Special flag used by Mona Lisa
    choose_integer = false;

    // System to remember what node where last offed and what was their handlers to restore if needed
    deactivated_cards: DojoNodeList = new dojo.NodeList();
    deactivated_cards_mid_dogma: DojoNodeList = new dojo.NodeList();
    deactivated_cards_can_endorse: DojoNodeList = new dojo.NodeList();
    erased_pagemaintitle_text = '';

    num_sets_in_play = 1;

    _actionTimerLabel = '';
    _actionTimerSeconds = 0;
    _callback: Function = (val: any) => { };
    _callbackParam = null;
    _actionTimerFunction = () => { };
    _actionTimerId: number | undefined = undefined;

    isLoadingComplete = false;
    private playerPanelResizeObserver?: ResizeObserver;

    constructor() {
        super();
        console.log('innovation constructor');
    }

    performServerAction(action: string, args: object = {}, onComplete?: (isError: boolean) => void, validateAction = true) {
        const call = this.bga.actions.performAction(action, args, { lock: true, checkAction: validateAction });
        if (!call) {
            if (onComplete) {
                onComplete(true);
            }
            return;
        }
        call.then(() => {
            if (onComplete) {
                onComplete(false);
            }
        }).catch(() => {
            if (onComplete) {
                onComplete(true);
            }
        });
    }

    debugTransfer(action: string) {
        let debug_card_list = this.getDebugCardList();
        this.performServerAction("debug_transfer", {
                card_id: debug_card_list.value,
                transfer_action: action,
            }, undefined, false);
    }

    debugTransferAll(location_from: string, location_to: string) {
        this.performServerAction("debug_transfer_all", {
                location_from: location_from,
                location_to: location_to,
            }, undefined, false);
    }

    getDebugCardList(): HTMLSelectElement {
        return <HTMLSelectElement>document.getElementById("debug_card_list")!;
    }

    debugSplay(direction: number) {
        let debug_color_list = this.getDebugColorList();
        this.performServerAction("debug_splay", {
                color: debug_color_list.value,
                direction: direction,
            }, undefined, false);
    }

    getDebugColorList(): HTMLSelectElement {
        return <HTMLSelectElement>document.getElementById("debug_color_list")!;
    }

    private buildGameArea(gamedatas: any) {
        const players = this.playersInInterfaceOrder(gamedatas);
        const teamGame = this.isTeamGame(gamedatas.players);
        const playerHtml = players.map(player => this.renderPlayerArea(player, teamGame)).join('');
        const html = `<div id="main_area_wrapper">
    <div id="main_area">
        <span></span>
        ${playerHtml}
    </div>
    ${this.renderDecksAndAchievements()}
</div>`;
        this.bga.gameArea.getElement().insertAdjacentHTML('beforeend', html);
    }

    private playersInInterfaceOrder(gamedatas: any): any[] {
        const players = Object.keys(gamedatas.players).map(id => {
            const player = gamedatas.players[id];
            return Object.assign({ id: player.id !== undefined ? player.id : Number(id) }, player);
        });
        players.sort((a, b) => Number(a.player_no || 0) - Number(b.player_no || 0));
        if (this.isSpectator) {
            return players;
        }
        const myIndex = players.findIndex(player => Number(player.id) === Number(this.player_id));
        if (myIndex <= 0) {
            return players;
        }
        return players.slice(myIndex).concat(players.slice(0, myIndex));
    }

    private isTeamGame(players: { [id: string]: Player }): boolean {
        const seen: { [team: string]: boolean } = {};
        for (const id in players) {
            const team = String(players[id].player_team);
            if (seen[team]) {
                return true;
            }
            seen[team] = true;
        }
        return false;
    }

    private hexToRgb(hex: string): [number, number, number] {
        const clean = hex.replace('#', '');
        const full = clean.length === 3 ? clean.split('').map(channel => channel + channel).join('') : clean;
        return [
            parseInt(full.substring(0, 2), 16),
            parseInt(full.substring(2, 4), 16),
            parseInt(full.substring(4, 6), 16),
        ];
    }

    private renderPlayerArea(player: any, teamGame: boolean): string {
        const playerId = player.id;
        const isMe = !this.isSpectator && Number(playerId) === Number(this.player_id);
        const color = String(player.color || '').replace('#', '');
        const rgb = this.hexToRgb(color);
        const name = isMe ? _('You') : player.name;
        const nameStyle = isMe ? `#${color}; display:none` : `#${color}`;
        const team = teamGame ? ' - ' + (color === '0000ff' ? _('Blue team') : _('Red team')) : '';
        const forecastClass = isMe ? " class='forecast_show_window'" : '';
        const scoreClass = isMe ? " class='score_show_window'" : '';
        let piles = '';
        for (let pileColor = 0; pileColor < 5; pileColor++) {
            piles += `<div class="pile_container">
                            <div class="pile board_${playerId}" id="board_${playerId}_${pileColor}"><div class="pile_count" id="pile_count_${playerId}_${pileColor}"></div>
                            </div>
                            <div class="splay_indicator" id="splay_indicator_${playerId}_${pileColor}"></div>
                        </div>`;
        }
        return `<div id="player_${playerId}" class="player whiteblock">
                <p id="name_${playerId}" style="color:${nameStyle};" class='player_name'>${name}<span>${team}</span></p>
                <div id="board_${playerId}" class="board">
                    ${piles}
                </div>
                <div id="revealed_container_${playerId}" class="revealed_container">
                    <div id="revealed_${playerId}" class="revealed"></div>
                </div>
                <div id="artifacts_${playerId}" class="artifacts">
                    <div id="display_container_${playerId}" class="display_container">
                        <div style="background-color:rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, .2);">
                            <p>${_('Artifact on Display')}</p>
                            <div id="display_${playerId}" class="display"></div>
                        </div>
                    </div>
                    <div id="museums_container_${playerId}" class="museums_container">
                        <div style="background-color:rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, .2);">
                            <p>${_('Museums')}</p>
                            <div id="museums_${playerId}" class="museums"></div>
                        </div>
                    </div>
                </div>
                <div id="hand_container_${playerId}" class="hand_container">
                    <div style="background-color:rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, .2);">
                        <p>${_('Hand')}</p>
                        <div id="hand_${playerId}" class="hand"></div>
                    </div>
                </div>
                <div id="progress_${playerId}" class="progress">
                    <div id="forecast_container_${playerId}" class="forecast_container">
                        <div style="background-color:rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, .2);">
                            <p id="forecast_text_${playerId}"${forecastClass}></p>
                            <div id="forecast_${playerId}" class="forecast"></div>
                        </div>
                    </div>
                    <div id="score_container_${playerId}" class="score_container">
                        <div style="background-color:rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, .2);">
                            <p id="score_text_${playerId}"${scoreClass}>${_('Score pile')}</p>
                            <div id="score_${playerId}" class="score"></div>
                        </div>
                    </div>
                    <div id="safe_container_${playerId}" class="safe_container">
                        <div style="background-color:rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, .2);">
                            <p id="safe_text_${playerId}"></p>
                            <div id="safe_${playerId}" class="safe"></div>
                        </div>
                    </div>
                    <div id="achievement_container_${playerId}" class="achievement_container">
                        <div style="background-color:rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, .2);">
                            <p id="achievements_text_${playerId}"></p>
                            <div id="achievements_${playerId}" class="achievements"></div>
                        </div>
                    </div>
                </div>
            </div>`;
    }

    private renderDeckGroup(group: number, ages: number[]): string {
        let sets = '';
        for (let type = 0; type <= 5; type++) {
            let piles = '';
            for (const age of ages) {
                piles += `<div id="deck_pile_${type}_${age}" class="deck_pile"><div class="deck_count" id="deck_count_${type}_${age}"></div><div class="deck" id="deck_${type}_${age}"></div></div>`;
            }
            sets += `<div id="deck_set_${type + 1}_${group}" class="deck_set">${piles}</div>`;
        }
        return sets;
    }

    private renderDecksAndAchievements(): string {
        const earlyAges = [1, 2, 3, 4, 5];
        const lateAges = [6, 7, 8, 9, 10, 11];
        return `<div id="decks_and_available_achievements">
        <div id="decks_and_title">
            <p class="text_center" id="decks_title">${_('Decks')}</p>
            <div id="decks">
                <div id="decks_1">
                    ${this.renderDeckGroup(1, earlyAges)}
                </div>
                <div id="decks_2">
                    ${this.renderDeckGroup(2, lateAges)}
                </div>
            </div>
        </div>
        <div id="available_relics_and_achievements_container">
            <div id="available_relics_container">
                <p class="text_center">${_('Available relics')}</p>
                <div id="relics"></div>
            </div>
            <div id="available_standard_achievements_container">
                <p class="text_center">${_('Standard achievements')}</p>
                <div id="achievements"></div>
            </div>
            <div id="available_special_achievements_container">
                <p class="text_center">${_('Special achievements')}</p>
                <div id="special_achievements"></div>
            </div>
            <div id="available_museums_container">
                <p class="text_center">${_('Available museums')}</p>
                <div id="available_museums"></div>
            </div>
            <div id="junk_container">
                <p id="junk_header" class="text_center">${_('Junk')}</p>
            </div>
        </div>
    </div>`;
    }

    /*
        setup:
        
        This method must set up the game user interface according to current game situation specified
        in parameters.
        
        The method is called each time the game interface is displayed to a player, ie:
        _ when the game starts
        _ when a player refreshes the game page (F5)
        
        "gamedatas" argument contains all datas retrieved by your "getAllDatas" PHP method.
    */
    public setup(gamedatas: any) {
        this.buildGameArea(gamedatas);
        dojo.destroy('debug_output');

        //****** CODE FOR DEBUG MODE
        if (!this.isSpectator && gamedatas.debug_mode == 1) {
            let main_area = $('main_area');

            // Prepend UI elements for debug area
            main_area.innerHTML =
                "</br><select id='debug_color_list'></select>"
                + "<button id='debug_unsplay' class='action-button debug_button bgabutton bgabutton_red'>UNSPLAY</button>"
                + "<button id='debug_splay_left' class='action-button debug_button bgabutton bgabutton_red'>SPLAY LEFT</button>"
                + "<button id='debug_splay_right' class='action-button debug_button bgabutton bgabutton_red'>SPLAY RIGHT</button>"
                + "<button id='debug_splay_up' class='action-button debug_button bgabutton bgabutton_red'>SPLAY UP</button>"
                + "<button id='debug_splay_aslant' class='action-button debug_button bgabutton bgabutton_red'>SPLAY ASLANT</button>"
                + main_area.innerHTML;
            if (gamedatas.echoes_expansion_enabled) {
                main_area.innerHTML = "<button id='debug_empty_forecast' class='action-button debug_button bgabutton bgabutton_red'>EMPTY FORECAST</button>" + main_area.innerHTML;
                main_area.innerHTML = "<button id='debug_foreshadow' class='action-button debug_button bgabutton bgabutton_red'>FORESHADOW</button>" + main_area.innerHTML;
            }
            if (gamedatas.artifacts_expansion_enabled) {
                main_area.innerHTML = "<button id='debug_dig' class='action-button debug_button bgabutton bgabutton_red'>DIG</button>" + main_area.innerHTML;
            }
            if (gamedatas.unseen_expansion_enabled) {
                main_area.innerHTML = "<button id='debug_empty_safe' class='action-button debug_button bgabutton bgabutton_red'>EMPTY SAFE</button>" + main_area.innerHTML;
                main_area.innerHTML = "<button id='debug_safeguard' class='action-button debug_button bgabutton bgabutton_red'>SAFEGUARD</button>" + main_area.innerHTML;
            }
            main_area.innerHTML =
                "<input type=\"text\" id=\"search_card_list\" placeholder=\"Search cards...\"></br><select id='debug_card_list'></select>"
                + "<button id='debug_draw' class='action-button debug_button bgabutton bgabutton_red'>DRAW</button>"
                + "<button id='debug_meld' class='action-button debug_button bgabutton bgabutton_red'>MELD</button>"
                + "<button id='debug_tuck' class='action-button debug_button bgabutton bgabutton_red'>TUCK</button>"
                + "<button id='debug_score' class='action-button debug_button bgabutton bgabutton_red'>SCORE</button>"
                + "<button id='debug_achieve' class='action-button debug_button bgabutton bgabutton_red'>ACHIEVE</button>"
                + "<button id='debug_return' class='action-button debug_button bgabutton bgabutton_red'>RETURN</button>"
                + "<button id='debug_topdeck' class='action-button debug_button bgabutton bgabutton_red'>TOPDECK</button>"
                + "<button id='debug_junk' class='action-button debug_button bgabutton bgabutton_red'>JUNK</button>"
                + main_area.innerHTML;

            // Populate dropdown lists
            for (let i = 0; i < Object.keys(gamedatas.cards).length; i++) {
                let key = Object.keys(gamedatas.cards)[i];
                let card = gamedatas.cards[key];
                // NOTE: The colors do not need to be translated because they only appear in the Studio anyway.
                let color = card.color == 0 ? "blue" : card.color == 1 ? "red" : card.color == 2 ? "green" : card.color == 3 ? "yellow" : "purple";
                if (isFountain(card.id)) {
                    $('debug_card_list').innerHTML += `<option value='${card.id}'> ${card.id} - Fountain (${color})</option>`;
                } else if (isFlag(card.id)) {
                    $('debug_card_list').innerHTML += `<option value='${card.id}'> ${card.id} - Flag (${color})</option>`;
                } else {
                    $('debug_card_list').innerHTML += `<option value='${card.id}'> ${card.id} - ${card.name} (Age ${card.age})</option>`;
                }
            }
            $('debug_color_list').innerHTML += `<option value='0'>Blue</option>`;
            $('debug_color_list').innerHTML += `<option value='1'>Red</option>`;
            $('debug_color_list').innerHTML += `<option value='2'>Green</option>`;
            $('debug_color_list').innerHTML += `<option value='3'>Yellow</option>`;
            $('debug_color_list').innerHTML += `<option value='4'>Purple</option>`;

            // Trigger events when buttons are clicked
            dojo.connect($('debug_draw'), 'onclick', (_) => this.debugTransfer("draw"));
            dojo.connect($('debug_meld'), 'onclick', (_) => this.debugTransfer("meld"));
            dojo.connect($('debug_tuck'), 'onclick', (_) => this.debugTransfer("tuck"));
            dojo.connect($('debug_score'), 'onclick', (_) => this.debugTransfer("score"));
            dojo.connect($('debug_achieve'), 'onclick', (_) => this.debugTransfer("achieve"));
            dojo.connect($('debug_return'), 'onclick', (_) => this.debugTransfer("return"));
            dojo.connect($('debug_topdeck'), 'onclick', (_) => this.debugTransfer("topdeck"));
            if (gamedatas.artifacts_expansion_enabled) {
                dojo.connect($('debug_dig'), 'onclick', (_) => this.debugTransfer("dig"));
            }
            if (gamedatas.echoes_expansion_enabled) {
                dojo.connect($('debug_foreshadow'), 'onclick', (_) => this.debugTransfer("foreshadow"));
                dojo.connect($('debug_empty_forecast'), 'onclick', (_) => this.debugTransferAll("forecast", "deck"));
            }
            if (gamedatas.fourth_edition) {
                dojo.connect($('debug_junk'), 'onclick', (_) => this.debugTransfer("junk"));
            }
            if (gamedatas.unseen_expansion_enabled) {
                dojo.connect($('debug_safeguard'), 'onclick', (_) => this.debugTransfer("safeguard"));
                dojo.connect($('debug_empty_safe'), 'onclick', (_) => this.debugTransferAll("safe", "deck"));
            }
            dojo.connect($('debug_unsplay'), 'onclick', (_) => this.debugSplay(0));
            dojo.connect($('debug_splay_left'), 'onclick', (_) => this.debugSplay(1));
            dojo.connect($('debug_splay_right'), 'onclick', (_) => this.debugSplay(2));
            dojo.connect($('debug_splay_up'), 'onclick', (_) => this.debugSplay(3));
            dojo.connect($('debug_splay_aslant'), 'onclick', (_) => this.debugSplay(4));

            // Make drop-down searchable
            document.getElementById("search_card_list")!.addEventListener("input", function () {
                const input = this as HTMLInputElement;
                const filter = input.value.toUpperCase();
                const select = document.getElementById("debug_card_list")!;
                const options = select.getElementsByTagName("option");
                for (let i = 0; i < options.length; i++) {
                    const option = options[i];
                    if (option.textContent!.toUpperCase().indexOf(filter) > -1) {
                        option.style.display = "";
                    } else {
                        option.style.display = "none";
                    }
                }
            });
        }
        //******

        this.card_browsing_window = new dijit.Dialog({ 'title': _("Browse All Cards") });
        this.special_achievement_selection_window = new dijit.Dialog({ 'title': _("Special Achievements") });
        this.my_score_verso_window = new dijit.Dialog({ 'title': _("Cards in your score pile (opponents cannot see this)") });
        this.my_forecast_verso_window = new dijit.Dialog({ 'title': _("Cards in your forecast (opponents cannot see this)") });
        this.text_for_expanded_mode = _("Show compact");
        this.text_for_compact_mode = _("Show expanded");
        this.text_for_view_normal = _("Look at all cards in piles");
        this.text_for_view_full = _("Resume normal view");

        // GENERAL INFO
        this.cards = [];
        let self = this;
        Object.keys(gamedatas.cards).forEach(function (id) {
            self.cards[id] = parseCard(gamedatas.cards[id]);
        });
        this.players = gamedatas.players;

        // PLAYER PANELS
        for (let player_id in this.players) {
            dojo.place(`<span class='achievements_to_win'>/${this.gamedatas.number_of_achievements_needed_to_win}<span>`, $('player_score_' + player_id), "after");
            dojo.place(this.format_string(jstpl_player_panel, { 'player_id': player_id }), this.bga.playerPanels.getElement(player_id));
            for (let icon = 1; icon <= 7; icon++) {
                let infos = { 'player_id': player_id, 'icon': icon };
                dojo.place(this.format_string(jstpl_ressource_icon, infos), $('symbols_' + player_id));
                dojo.place(this.format_string(jstpl_ressource_count, infos), $('ressource_counts_' + player_id));
            }
            if (!this.gamedatas.fourth_edition) {
                dojo.style(`ressource_icon_${player_id}_7`, 'display', 'none');
                dojo.style(`ressource_count_${player_id}_7`, 'display', 'none');
            }
        }

        this.addCustomTooltipToClass("score_count", _("Score"), "");
        this.addCustomTooltipToClass("hand_count", _("Number of cards in hand"), "");
        this.addCustomTooltipToClass("max_age_on_board", _("Max age on board top cards"), "");
        this.addCustomTooltipToClass("forecast_count", _("Number of cards in forecast"), "");

        for (let icon = 1; icon <= 7; icon++) {
            this.addCustomTooltipToClass("ressource_" + icon, _("Number of visible ${icons} on the board").replace('${icons}', this.square('P', 'icon', icon, 'in_tooltip')), "");
        }

        // Counters for score
        this.counter["score"] = {};
        for (let player_id in this.players) {
            this.counter["score"][player_id] = new ebg.counter();
            this.counter["score"][player_id].create($("score_count_" + player_id));
            this.counter["score"][player_id].setValue(gamedatas.score[player_id]);
        }

        // Counters for max age on board
        this.counter["max_age_on_board"] = {};
        for (let player_id in this.players) {
            this.counter["max_age_on_board"][player_id] = new ebg.counter();
            this.counter["max_age_on_board"][player_id].create($("max_age_on_board_" + player_id));
            this.counter["max_age_on_board"][player_id].setValue(gamedatas.max_age_on_board[player_id]);
        }

        // Counters for ressources
        this.counter["resource_count"] = {};
        for (let player_id in this.players) {
            this.counter["resource_count"][player_id] = {};
            for (let icon = 1; icon <= 7; icon++) {
                this.counter["resource_count"][player_id][icon] = new ebg.counter();
                this.counter["resource_count"][player_id][icon].create($("ressource_count_" + player_id + "_" + icon));
                this.counter["resource_count"][player_id][icon].setValue(gamedatas.ressource_counts[player_id][icon]);
            }
        }
        if (gamedatas.artifact_on_display_icons != null && gamedatas.artifact_on_display_icons.resource_icon != null) {
            this.updateResourcesForArtifactOnDisplay(
                gamedatas.active_player,
                gamedatas.artifact_on_display_icons.resource_icon,
                gamedatas.artifact_on_display_icons.resource_count_delta);
        }

        // Action indicator
        for (let player_id in this.players) {
            dojo.place("<div id='action_indicator_" + player_id + "' class='action_indicator'></div>", $('ressources_' + player_id), 'after');
        }
        if (gamedatas.active_player !== null) {
            this.givePlayerActionCard(gamedatas.active_player, gamedatas.action_number);
        }

        if (this.gamedatas.artifacts_expansion_enabled) {
            this.num_sets_in_play++;
        }
        if (this.gamedatas.cities_expansion_enabled) {
            this.num_sets_in_play++;
        }
        if (this.gamedatas.echoes_expansion_enabled) {
            this.num_sets_in_play++;
        }
        if (this.gamedatas.figures_expansion_enabled) {
            this.num_sets_in_play++;
        }
        if (this.gamedatas.unseen_expansion_enabled) {
            this.num_sets_in_play++;
        }
        if (this.num_sets_in_play > 2) {
            this.delta.deck = { "x": 0.25, "y": 0.25 }; // overlap
        }

        // DECKS
        this.zone["deck"] = {};
        for (let type = 0; type <= 5; type++) {
            this.zone["deck"][type] = {};
            for (let age = 1; age <= 11; age++) {

                if (age == 11 && !this.gamedatas.fourth_edition) {
                    dojo.style(`deck_pile_${type}_11`, 'display', 'none');
                    continue;
                }

                // Creation of the zone
                this.zone["deck"][type][age] = this.createZone('deck', 0, type, age, null, /*grouped_by_age_type_and_is_relic=*/ false, /*counter_method=*/ "COUNT", /*counter_display_zero=*/ false);
                this.setPlacementRules(this.zone["deck"][type][age], /*left_to_right=*/ true);

                // Add cards to zone according to the current situation
                let num_cards = gamedatas.deck_counts[type][age];
                for (let i = 0; i < num_cards; i++) {
                    this.createAndAddToZone(this.zone["deck"][type][age], i, age, type, /*is_relic=*/ 0, null, dojo.body(), null);
                }

                // TODO(FIGURES): Handle the case where there are 5 sets.
                if (this.num_sets_in_play == 3) {
                    dojo.addClass(`deck_count_${type}_${age}`, 'three_sets');
                    dojo.addClass(`deck_pile_${type}_${age}`, 'three_sets');
                } else if (this.num_sets_in_play == 4) {
                    dojo.addClass(`deck_count_${type}_${age}`, 'four_sets');
                    dojo.addClass(`deck_pile_${type}_${age}`, 'four_sets');
                } else if (this.num_sets_in_play == 5) {
                    dojo.addClass(`deck_count_${type}_${age}`, 'five_sets');
                    dojo.addClass(`deck_pile_${type}_${age}`, 'five_sets');
                }
            }
        }
        if (!gamedatas.artifacts_expansion_enabled) {
            dojo.byId('deck_set_2_1').style.display = 'none';
            dojo.byId('deck_set_2_2').style.display = 'none';
        }
        if (!gamedatas.cities_expansion_enabled) {
            dojo.byId('deck_set_3_1').style.display = 'none';
            dojo.byId('deck_set_3_2').style.display = 'none';
        }
        if (!gamedatas.echoes_expansion_enabled) {
            dojo.byId('deck_set_4_1').style.display = 'none';
            dojo.byId('deck_set_4_2').style.display = 'none';
        }
        if (!gamedatas.figures_expansion_enabled) {
            dojo.byId('deck_set_5_1').style.display = 'none';
            dojo.byId('deck_set_5_2').style.display = 'none';
        }
        if (!gamedatas.unseen_expansion_enabled) {
            dojo.byId('deck_set_6_1').style.display = 'none';
            dojo.byId('deck_set_6_2').style.display = 'none';
        }

        // AVAILABLE RELICS
        this.zone["relics"] = {};
        this.zone["relics"]["0"] = this.createZone('relics', 0, null, null, null, /*grouped_by_age_type_and_is_relic=*/ true);
        this.setPlacementRulesForRelics();
        if (gamedatas.relics_enabled) {
            for (let i = 0; i < gamedatas.unclaimed_relics.length; i++) {
                let relic = gamedatas.unclaimed_relics[i];
                this.createAndAddToZone(this.zone["relics"]["0"], i, relic.age, relic.type, relic.is_relic, null, dojo.body(), null);
                if (this.canShowCardTooltip(relic['id'])) {
                    this.addTooltipForCard(relic);
                }
            }
        } else {
            dojo.byId('available_relics_container').style.display = 'none';
        }

        // AVAILABLE MUSEUMS
        this.zone["available_museums"] = {};
        this.zone["available_museums"]["0"] = this.createZone('available_museums', 0, null, null, null, /*grouped_by_age_type_and_is_relic=*/ false);
        this.setPlacementRulesForAvailableMuseums();
        if (gamedatas.artifacts_expansion_enabled && gamedatas.fourth_edition) {
            for (let i = 0; i < gamedatas.unclaimed_museums.length; i++) {
                let museum = gamedatas.unclaimed_museums[i];
                this.createAndAddToZone(this.zone["available_museums"]["0"], i, museum.age, museum.type, museum.is_relic, museum.id, dojo.body(), museum);
                if (this.canShowCardTooltip(museum['id'])) {
                    this.addTooltipForCard(museum);
                }
            }
        } else {
            dojo.byId('available_museums_container').style.display = 'none';
        }

        // AVAILABLE STANDARD ACHIEVEMENTS
        // Creation of the zone
        this.zone["achievements"] = {};

        // Add cards to zone according to the current situation
        if (gamedatas.unclaimed_standard_achievement_counts !== null) {
            this.zone["achievements"]["0"] = this.createZone('achievements', 0, null, null, null, /*grouped_by_age_type_and_is_relic=*/ true);
            this.setPlacementRulesForAchievements();
            for (let type = 0; type <= 5; type++) {
                for (let is_relic = 0; is_relic <= 1; is_relic++) {
                    for (let age = 1; age <= 11; age++) {
                        let num_cards = gamedatas.unclaimed_standard_achievement_counts[type][is_relic][age];
                        for (let i = 0; i < num_cards; i++) {
                            this.createAndAddToZone(this.zone["achievements"]["0"], i, age, type, is_relic, null, dojo.body(), null);
                            if (!this.isSpectator) {
                                // Construct card object so that we can add a tooltip to the achievement
                                // TODO(LATER): Simplify addTooltipForStandardAchievement once the other callsite is removed.
                                let achievement = { 'location': 'achievements', 'owner': 0, 'type': type, 'age': age, 'is_relic': is_relic };
                                this.addTooltipForStandardAchievement(achievement);
                            }
                        }
                    }
                }
            }
        } else {
            // TODO(LATER): Remove this once it is safe to do so.
            this.zone["achievements"]["0"] = this.createZone('achievements', 0);
            this.setPlacementRulesForAchievements();
            for (let i = 0; i < gamedatas.unclaimed_achievements.length; i++) {
                let achievement = gamedatas.unclaimed_achievements[i];
                if (achievement.age === null) {
                    continue;
                }
                this.createAndAddToZone(this.zone["achievements"]["0"], i, achievement.age, achievement.type, achievement.is_relic, null, dojo.body(), null);
                if (!this.isSpectator) {
                    this.addTooltipForStandardAchievement(achievement);
                }
            }
        }

        // AVAILABLE SPECIAL ACHIEVEMENTS
        // Creation of the zone
        this.zone["special_achievements"] = {};
        this.zone["special_achievements"]["0"] = this.createZone('special_achievements', 0);
        this.setPlacementRulesForSpecialAchievements();

        // Add cards to zone according to the current situation
        for (let i = 0; i < gamedatas.unclaimed_achievements.length; i++) {
            let achievement = gamedatas.unclaimed_achievements[i];
            if (achievement.age !== null) {
                continue;
            }
            this.createAndAddToZone(this.zone["special_achievements"]["0"], i, null, achievement.type, achievement.is_relic, achievement.id, dojo.body(), null);
            this.addTooltipForCard(achievement);
        }

        // Add another button here to open up the special achievements popup
        let browse_special_achievements_button = this.format_string_recursive("<i id='browse_special_achievements_button' class='bgabutton bgabutton_gray'>${button_text}</i>", { 'button_text': _("Browse"), 'i18n': ['button_text'] });
        dojo.place(browse_special_achievements_button, 'special_achievements', 'after');
        this.on(dojo.query('#browse_special_achievements_button'), 'onclick', 'click_open_special_achievement_browsing_window');

        // PLAYERS' HANDS
        this.zone["hand"] = {};
        for (let player_id in this.players) {
            // Creation of the zone
            let zone = this.createZone('hand', player_id, null, null, null, /*grouped_by_age_type_and_is_relic=*/ true, /*counter_method=*/ "COUNT", /*counter_display_zero=*/ true);
            this.zone["hand"][player_id] = zone;
            this.setPlacementRules(zone, /*left_to_right=*/ true);

            // Add cards to zone according to the current situation
            if (Number(player_id) == this.player_id) {
                for (let i = 0; i < gamedatas.my_hand.length; i++) {
                    let card = gamedatas.my_hand[i];
                    this.createAndAddToZone(zone, card.position, card.age, card.type, card.is_relic, card.id, dojo.body(), card);
                    if (gamedatas.turn0 && card.selected == 1) {
                        this.selected_card = card;
                    }
                    // Add tooltip
                    this.addTooltipForCard(card);
                }
            } else {
                for (let type = 0; type <= 5; type++) {
                    for (let is_relic = 0; is_relic <= 1; is_relic++) {
                        for (let age = 1; age <= 11; age++) {
                            let num_cards = gamedatas.hand_counts[player_id][type][is_relic][age];
                            for (let i = 0; i < num_cards; i++) {
                                this.createAndAddToZone(zone, i, age, type, is_relic, null, dojo.body(), null);
                                if (is_relic) {
                                    // Construct card object so that we can add a tooltip to the relic
                                    let relic = { 'location': 'hand', 'owner': player_id, 'type': type, 'age': age, 'is_relic': is_relic, 'id': 212 + age };
                                    if (this.canShowCardTooltip(relic['id'])) {
                                        this.addTooltipForCard(relic);
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // PLAYERS' ARTIFACTS ON DISPLAY
        this.zone["display"] = {};
        for (let player_id in this.players) {
            if (!gamedatas.artifacts_expansion_enabled) {
                dojo.byId('display_container_' + player_id).style.display = 'none';
                continue;
            }

            // Creation of the zone
            let zone = this.createZone('display', player_id, null, null, null);
            this.zone["display"][player_id] = zone;
            this.setPlacementRules(zone, /*left_to_right=*/ true);

            // Add card to zone if it exists
            let card = gamedatas.artifacts_on_display[player_id];
            if (card != null) {
                this.createAndAddToZone(zone, card.position, card.age, card.type, card.is_relic, card.id, dojo.body(), card);
                this.addTooltipForCard(card);
            }
        }

        // PLAYERS' MUSEUMS
        this.zone["museums"] = {};
        for (let player_id in this.players) {
            // Creation of the zone
            let zone = this.createZone('museums', player_id, null, null, null);
            this.zone["museums"][player_id] = zone;
            this.setPlacementRulesForPlayerMuseums(zone);

            if (!gamedatas.artifacts_expansion_enabled || !gamedatas.fourth_edition) {
                dojo.byId('museums_container_' + player_id).style.display = 'none';
                continue;
            }

            // Add cards to zone
            let cards = gamedatas.artifacts_in_museums[player_id];
            for (let card of cards) {
                this.createAndAddToZone(zone, card.position, card.age, card.type, card.is_relic, card.id, dojo.body(), card);
                this.addTooltipForCard(card);
            }
        }

        // PLAYERS' FORECAST
        this.zone["forecast"] = {};
        for (let player_id in this.players) {
            // Creation of the zone
            this.zone["forecast"][player_id] = this.createZone('forecast', player_id, null, null, null, /*grouped_by_age_type_and_is_relic=*/ true, /*counter_method=*/ "COUNT", /*counter_display_zero=*/ true);
            this.setPlacementRules(this.zone["forecast"][player_id], /*left_to_right=*/ true);

            // Add cards to zone according to the current situation
            for (let type = 0; type <= 5; type++) {
                for (let is_relic = 0; is_relic <= 1; is_relic++) {
                    let forecast_count = gamedatas.forecast_counts[player_id][type][is_relic];
                    for (let age = 1; age <= 11; age++) {
                        let num_cards = forecast_count[age];
                        for (let i = 0; i < num_cards; i++) {
                            this.createAndAddToZone(this.zone["forecast"][player_id], i, age, type, is_relic, null, dojo.body(), null);
                        }
                    }
                }
            }

            if (!this.gamedatas.echoes_expansion_enabled) {
                dojo.byId('forecast_text_' + player_id).style.display = 'none';
                dojo.byId('forecast_count_' + player_id).style.display = 'none';
                dojo.byId('forecast_count_container_' + player_id).style.display = 'none';
                dojo.byId('forecast_container_' + player_id).style.display = 'none';
            }
        }

        // PLAYERS' SCORE
        this.zone["score"] = {};
        for (let player_id in this.players) {
            // Creation of the zone
            this.zone["score"][player_id] = this.createZone('score', player_id, null, null, null, /*grouped_by_age_type_and_is_relic=*/ true);
            this.setPlacementRules(this.zone["score"][player_id], /*left_to_right=*/ true);

            // Add cards to zone according to the current situation
            for (let type = 0; type <= 5; type++) {
                for (let is_relic = 0; is_relic <= 1; is_relic++) {
                    let score_count = gamedatas.score_counts[player_id][type][is_relic];
                    for (let age = 1; age <= 11; age++) {
                        let num_cards = score_count[age];
                        for (let i = 0; i < num_cards; i++) {
                            this.createAndAddToZone(this.zone["score"][player_id], i, age, type, is_relic, null, dojo.body(), null);
                            if (is_relic) {
                                // Construct card object so that we can add a tooltip to the relic
                                let relic = { 'location': 'hand', 'owner': player_id, 'type': type, 'age': age, 'is_relic': is_relic, 'id': 212 + age };
                                if (this.canShowCardTooltip(relic['id'])) {
                                    this.addTooltipForCard(relic);
                                }
                            }
                        }
                    }
                }
            }
        }

        // My forecast: create an extra zone to show the versos of the cards at will in a windows
        if (!this.isSpectator && this.gamedatas.echoes_expansion_enabled) {
            this.my_forecast_verso_window!.attr("content", "<div id='my_forecast_verso'></div><a id='forecast_close_window' class='bgabutton bgabutton_blue'>" + _("Close") + "</a>");
            this.zone["my_forecast_verso"] = this.createZone('my_forecast_verso', this.player_id, null, null, null, /*grouped_by_age_type_and_is_relic=*/ true);
            this.setPlacementRules(this.zone["my_forecast_verso"], /*left_to_right=*/ true);
            for (let i = 0; i < gamedatas.my_forecast.length; i++) {
                let card = gamedatas.my_forecast[i];
                this.createAndAddToZone(this.zone["my_forecast_verso"], card.position, card.age, card.type, card.is_relic, card.id, dojo.body(), card);
                this.addTooltipForCard(card);
            }
            // Provide links to get access to that window and close it
            dojo.connect($('forecast_text_' + this.player_id), 'onclick', this, 'click_display_forecast_window');
            dojo.connect($('forecast_close_window'), 'onclick', this, 'click_close_forecast_window');
        }

        // My score: create an extra zone to show the versos of the cards at will in a windows
        if (!this.isSpectator) {
            this.my_score_verso_window!.attr("content", "<div id='my_score_verso'></div><a id='score_close_window' class='bgabutton bgabutton_blue'>" + _("Close") + "</a>");
            this.zone["my_score_verso"] = this.createZone('my_score_verso', this.player_id, null, null, null, /*grouped_by_age_type_and_is_relic=*/ true);
            this.setPlacementRules(this.zone["my_score_verso"], /*left_to_right=*/ true);
            for (let i = 0; i < gamedatas.my_score.length; i++) {
                let card = gamedatas.my_score[i];
                this.createAndAddToZone(this.zone["my_score_verso"], card.position, card.age, card.type, card.is_relic, card.id, dojo.body(), card);
                this.addTooltipForCard(card);
            }
            // Provide links to get access to that window and close it
            dojo.connect($('score_text_' + this.player_id), 'onclick', this, 'click_display_score_window');
            dojo.connect($('score_close_window'), 'onclick', this, 'click_close_score_window');
        }

        // PLAYERS' ACHIEVEMENTS
        for (let player_id in this.players) {
            // Creation of the zone
            this.zone["achievements"][player_id] = this.createZone('achievements', player_id);
            this.setPlacementRules(this.zone["achievements"][player_id], /*left_to_right=*/ true);

            // Add cards to zone according to the current situation
            let achievements = gamedatas.claimed_achievements[player_id];
            for (let i = 0; i < achievements.length; i++) {
                let achievement = achievements[i];
                if (isFlag(parseInt(achievement.id)) || isFountain(parseInt(achievement.id))) {
                    this.createAndAddToZone(this.zone["achievements"][player_id], i, null, achievement.type, achievement.is_relic, achievement.id, dojo.body(), achievement);
                    this.addTooltipForCard(achievement);
                } else if (achievement.age == null) { // Special achievement
                    this.createAndAddToZone(this.zone["achievements"][player_id], i, null, achievement.type, achievement.is_relic, achievement.id, dojo.body(), null);
                    this.addTooltipForCard(achievement);
                } else {
                    // Normal achievement or relic
                    this.createAndAddToZone(this.zone["achievements"][player_id], i, achievement.age, achievement.type, achievement.is_relic, null, dojo.body(), null);
                    if (achievement.is_relic && this.canShowCardTooltip(achievement.id)) {
                        this.addTooltipForCard(achievement);
                    }
                }
            }
        }

        // PLAYERS' SAFE
        this.zone["safe"] = {};
        for (let player_id in this.players) {
            // Creation of the zone
            this.zone["safe"][player_id] = this.createZone('safe', player_id, null, null, null, /*grouped_by_age_type_and_is_relic=*/ true);
            this.setPlacementRules(this.zone["safe"][player_id], /*left_to_right=*/ true);

            // Add cards to zone according to the current situation
            for (let type = 0; type <= 5; type++) {
                let safe_count = gamedatas.safe_counts[player_id][type];
                for (let age = 1; age <= 11; age++) {
                    let num_cards = safe_count[age];
                    for (let i = 0; i < num_cards; i++) {
                        this.createAndAddToZone(this.zone["safe"][player_id], i, age, type, /*is_relic=*/ 0, null, dojo.body(), null);
                    }
                }
            }

            if (!this.gamedatas.unseen_expansion_enabled) {
                dojo.byId('safe_text_' + player_id).style.display = 'none';
                dojo.byId('safe_container_' + player_id).style.display = 'none';
            }
        }

        // PLAYER BOARD
        // Display mode
        if (!this.isSpectator) {
            this.display_mode = gamedatas.display_mode;
            this.view_full = gamedatas.view_full;
        }

        // Stacks
        this.zone["board"] = {};
        this.number_of_splayed_piles = 0;
        for (let player_id in this.players) {
            this.zone["board"][player_id] = {};
            let player_board = gamedatas.board[player_id];
            let player_splay_directions = gamedatas.board_splay_directions[player_id];
            let player_splay_directions_in_clear = gamedatas.board_splay_directions_in_clear[player_id];

            for (let color = 0; color < 5; color++) {
                let splay_direction = player_splay_directions[color];
                let splay_direction_in_clear = player_splay_directions_in_clear[color];

                // Creation of the zone
                this.zone["board"][player_id][color] = this.createZone('board', player_id, null, null, color, /*grouped_by_age_type_and_is_relic=*/ false, /*counter_method=*/ "COUNT", /*counter_display_zero=*/ false);

                // Disable pile counters
                if (this.bga.userPreferences.get(113) == 1) {
                    dojo.style(`pile_count_${player_id}_${color}`, 'display', 'none');
                }

                // Splay indicator
                dojo.addClass('splay_indicator_' + player_id + '_' + color, 'splay_' + splay_direction);
                if (splay_direction > 0) {
                    this.number_of_splayed_piles++;
                    this.addCustomTooltip('splay_indicator_' + player_id + '_' + color, dojo.string.substitute(_('This stack is splayed ${direction}.'), { 'direction': '<b>' + splay_direction_in_clear + '</b>' }), '')
                }

                // Add cards to zone according to the current situation
                let cards_in_pile = player_board[color];
                for (let i = 0; i < cards_in_pile.length; i++) {
                    let card = cards_in_pile[i];
                    this.createAndAddToZone(this.zone["board"][player_id][color], card.position, card.age, card.type, card.is_relic, card.id, dojo.body(), card)

                    // Add tooltip
                    this.addTooltipForCard(card);
                }

                this.refreshSplay(this.zone["board"][player_id][color], splay_direction)
            }
        }

        // REVEALED ZONE
        this.zone["revealed"] = {};
        for (let player_id in this.players) {
            let zone = this.createZone('revealed', player_id, null, null, null);
            this.zone["revealed"][player_id] = zone;
            dojo.style(zone.container_div, 'display', 'none');
            this.setPlacementRules(zone, /*left_to_right=*/ true);

            let revealed_cards = gamedatas.revealed[player_id];
            for (let i = 0; i < revealed_cards.length; i++) {
                let card = revealed_cards[i];
                this.createAndAddToZone(zone, card.position, card.age, card.type, card.is_relic, card.id, dojo.body(), card)

                // Add tooltip
                this.addTooltipForCard(card);
            }
        }

        // Button for view full
        this.addButtonForViewFull();

        // Button for display mode
        this.addButtonForSplayMode();
        if (this.number_of_splayed_piles > 0) { // If at least there is one splayed color on any player board
            this.enableButtonForSplayMode();
        }
        // Button for looking at cards (including special achievements)
        this.addButtonForBrowsingCards();
        for (let i = 0; i < gamedatas.unclaimed_achievements.length; i++) {
            let achievement = gamedatas.unclaimed_achievements[i];
            if (achievement.age === null) {
                dojo.query('#special_achievement_summary_' + achievement.id).addClass('unclaimed');
            }
        }

        if (!this.isSpectator) {
            this.number_of_tucked_cards = gamedatas.monument_counters.number_of_tucked_cards;
            this.number_of_scored_cards = gamedatas.monument_counters.number_of_tucked_cards;
            this.refreshSpecialAchievementProgression();
        }

        // JUNK
        this.zone["junk"] = {};
        this.zone["junk"]["0"] = this.createZone('junk', 0, null, null, null, /*grouped_by_age_type_and_is_relic=*/ true);
        this.setPlacementRules(this.zone["junk"]["0"], /*left_to_right=*/ true);
        for (let type = 0; type <= 5; type++) {
            for (let is_relic = 0; is_relic <= 1; is_relic++) {
                for (let age = 1; age <= 11; age++) {
                    let num_cards = gamedatas.junk_counts[type][is_relic][age];
                    for (let i = 0; i < num_cards; i++) {
                        this.createAndAddToZone(this.zone["junk"]["0"], i, age, type, is_relic, null, dojo.body(), null);
                    }
                }
            }
        }
        for (const card of gamedatas.junked_special_achievements ?? []) {
            this.createAndAddToZone(this.zone["junk"]["0"], card.position, card.age, card.type, card.is_relic, card.id, dojo.body(), null);
            this.addTooltipForCard(card);
        }
        if (!this.gamedatas.fourth_edition) {
            dojo.byId('junk_container').style.display = 'none';
        }

        // Add a button here to open up the junk popup
        let browse_junk_button = this.format_string_recursive("<i id='browse_junk_button' class='bgabutton bgabutton_gray'>${button_text}</i>", { 'button_text': _("Browse"), 'i18n': ['button_text'] });
        dojo.place(browse_junk_button, 'junk_header', 'after');
        this.on(dojo.query('#browse_junk_button'), 'onclick', 'click_open_junk_browsing_window');

        // CURRENT DOGMA CARD EFFECT
        if (gamedatas.JSCardEffectQuery !== null) {
            // Highlight the current effect if visible
            dojo.query(gamedatas.JSCardEffectQuery).addClass('current_effect');
        }

        // Hide player's area if they have been eliminated from the game (e.g. Exxon Valdez)
        for (let player_id in this.players) {
            if (this.players[player_id].eliminated == 1) {
                dojo.byId('player_' + player_id).style.display = 'none';
            }
        }

        this.refreshAchievementsCounts();
        if (this.gamedatas.echoes_expansion_enabled) {
            this.refreshForecastCounts();
        }
        if (this.gamedatas.unseen_expansion_enabled) {
            this.refreshSafeCounts();
        }

        this.onScreenWidthChange();

        this.refreshLayout();

        // Force refresh page on resize if width changes
        window.onresize = function () {
            self.refreshLayout();
        }

        // Moving logs to a second column changes the player-panel width without
        // resizing the window. Reflow before the decks overlap those panels.
        const playerPanel = document.getElementById('right-side');
        if (playerPanel && typeof ResizeObserver !== 'undefined') {
            let previousWidth = playerPanel.getBoundingClientRect().width;
            this.playerPanelResizeObserver = new ResizeObserver(() => {
                const width = playerPanel.getBoundingClientRect().width;
                if (width !== previousWidth) {
                    previousWidth = width;
                    this.refreshLayout();
                }
            });
            this.playerPanelResizeObserver.observe(playerPanel);
        }

        // Setup game notifications to handle (see "setupNotifications" method below)
        this.setupNotifications();

        console.log("Ending game setup");
    }

    /* [Undocumented] Override BGA framework functions to call onLoadingComplete when loading is done */
    setLoader(value: number, max: number) {
        this.inherited(arguments);
        if (!this.isLoadingComplete && value >= 100) {
            this.isLoadingComplete = true;
            this.onLoadingComplete();
        }
    }

    onLoadingComplete() {
        // Add card tooltips to existing game log messages
        this.cards.forEach(card => {
            // For some reason, after a page refresh, each entry in the game log is located in two diffferent
            // spots on the page, meaning that each span holding a card name no longer has a unique ID (since
            // it appears exactly twice), and BGA's framework to add a tooltip requires that it has a unique ID.
            // The workaround here is to first remove the extra IDs, before trying to add the tooltips.
            dojo.query("#chatbar .card_id_" + card.id).removeAttr('id');
            let elements = dojo.query(".card_id_" + card.id);
            if (elements.length > 0 && this.canShowCardTooltip(card.id)) {
                this.addCustomTooltipToClass("card_id_" + card.id, this.getTooltipForCard(card.id), "");
            }
        });
    }

    onScreenWidthChange() {
        // Remove broken "zoom" property added by BGA framework
        this.gameinterface_zoomFactor = 1;
        $("page-content").style.removeProperty("zoom");
        $("page-title").style.removeProperty("zoom");
        $("right-side-first-part").style.removeProperty("zoom");
    }

    refreshLayout() {
        let on_mobile = dojo.hasClass('ebd-body', 'mobile_version');
        let window_width = Math.max(dojo.window.getBox().w, 640); // 640 is set in game_interface_width.min in gameinfos.inc.php
        let player_panel_width = on_mobile ? 0 : dojo.position('right-side').w + 10;
        let decks_width = 214;

        let decks_on_right = this.bga.userPreferences.get(112) == 1;

        let main_area_width: number;
        if (decks_on_right) {
            main_area_width = window_width - player_panel_width - decks_width;
        } else if (on_mobile) {
            main_area_width = window_width;
        } else {
            main_area_width = window_width - player_panel_width;
        }
        dojo.style('main_area', 'width', main_area_width + 'px');

        if (decks_on_right) {
            dojo.style('main_area_wrapper', 'flex-direction', 'row');
            dojo.style('decks_and_available_achievements', 'flex-direction', 'column');
            dojo.style('available_relics_and_achievements_container', 'display', 'unset');
        } else {
            dojo.style('main_area_wrapper', 'flex-direction', 'column');
            dojo.style('decks_and_available_achievements', 'flex-direction', 'row');
            dojo.style('available_relics_and_achievements_container', 'display', 'inline-block');
        }

        if (this.num_sets_in_play == 1) {
            dojo.style('decks', 'display', 'flex');
        } else {
            dojo.style('decks', 'display', 'inline-block');
        }

        let main_area_inner_width = main_area_width - 23;
        if (this.gamedatas.echoes_expansion_enabled) {
            main_area_inner_width -= 7;
        }
        if (this.gamedatas.unseen_expansion_enabled) {
            main_area_inner_width -= 7;
        }

        // Calculation relies on this.delta.forecast.x == this.delta.score.x == this.delta.achievements.x == this.delta.safe.x
        let num_cards_in_row = Math.floor(main_area_inner_width / this.delta.score.x);
        let num_safe_cards_in_row = this.gamedatas.unseen_expansion_enabled ? 1 : 0;
        this.num_cards_in_row.set("safe", num_safe_cards_in_row);
        let num_forecast_score_achievements_cards = num_cards_in_row - num_safe_cards_in_row;
        let num_achievements_cards_in_row = Math.floor(num_forecast_score_achievements_cards / 3);
        if (num_achievements_cards_in_row < 3) {
            num_achievements_cards_in_row = 3;
        }
        if (num_achievements_cards_in_row > this.gamedatas.number_of_achievements_needed_to_win) {
            num_achievements_cards_in_row = this.gamedatas.number_of_achievements_needed_to_win;
        }
        // If we're splitting the achievements across two rows, let's make the rows as even as possible
        if (this.gamedatas.number_of_achievements_needed_to_win / 2 < num_achievements_cards_in_row && num_achievements_cards_in_row < this.gamedatas.number_of_achievements_needed_to_win) {
            num_achievements_cards_in_row = Math.ceil(this.gamedatas.number_of_achievements_needed_to_win / 2);
        }
        this.num_cards_in_row.set("achievements", num_achievements_cards_in_row);

        let num_forecast_cards_in_row: number;
        let num_score_cards_in_row: number;
        if (this.gamedatas.echoes_expansion_enabled) {
            num_forecast_cards_in_row = Math.floor((num_forecast_score_achievements_cards - num_achievements_cards_in_row) / 2);
            num_score_cards_in_row = num_forecast_cards_in_row;
        } else {
            num_forecast_cards_in_row = 0;
            num_score_cards_in_row = num_forecast_score_achievements_cards - num_achievements_cards_in_row;
        }
        this.num_cards_in_row.set("forecast", num_forecast_cards_in_row);
        this.num_cards_in_row.set("score", num_score_cards_in_row);

        const safe_container_width = num_safe_cards_in_row * this.delta.safe.x;
        const forecast_container_width = num_forecast_cards_in_row * this.delta.forecast.x;
        const achievement_container_width = num_achievements_cards_in_row * this.delta.achievements.x;
        const score_container_width = main_area_inner_width - forecast_container_width - achievement_container_width - safe_container_width;
        let museum_container_width = 0;
        for (let player_id in this.players) {
            const hand_width = dojo.position('hand_container_' + player_id).w;
            dojo.style('forecast_container_' + player_id, 'width', forecast_container_width + 'px');
            dojo.style('forecast_' + player_id, 'width', forecast_container_width + 'px');
            dojo.setStyle(this.zone["forecast"][player_id].container_div, 'width', forecast_container_width + "px");
            dojo.style('score_container_' + player_id, 'width', score_container_width + 'px');
            dojo.style('score_' + player_id, 'width', score_container_width + 'px');
            dojo.setStyle(this.zone["score"][player_id].container_div, 'width', score_container_width + "px");
            dojo.style('achievement_container_' + player_id, 'width', achievement_container_width + 'px');
            dojo.style('achievements_' + player_id, 'width', achievement_container_width + 'px');
            dojo.setStyle(this.zone["achievements"][player_id].container_div, 'width', achievement_container_width + "px");
            dojo.style('safe_container_' + player_id, 'width', safe_container_width + 'px');
            dojo.style('safe_' + player_id, 'width', safe_container_width + 'px');
            dojo.setStyle(this.zone["safe"][player_id].container_div, 'width', safe_container_width + "px");
            dojo.style('progress_' + player_id, 'width', hand_width + 'px');
            dojo.style('artifacts_' + player_id, 'width', hand_width + 'px');
            museum_container_width = dojo.position('museums_' + player_id).w; // This value will be the same for all players
        }

        this.num_cards_in_row.set("museums", Math.floor(museum_container_width / this.delta.museums.x));
        this.num_cards_in_row.set("my_hand", Math.floor(main_area_inner_width / this.delta.my_hand.x));
        this.num_cards_in_row.set("opponent_hand", Math.floor(main_area_inner_width / this.delta.opponent_hand.x));

        if (this.gamedatas.fourth_edition) {
            this.refreshJunkZoneLayout(window_width);
        }

        // TODO(LATER): Figure out how to disable the animations while resizing the zones.
        for (let player_id in this.players) {
            this.zone["museums"][player_id].updateDisplay();
            this.zone["forecast"][player_id].updateDisplay();
            this.zone["score"][player_id].updateDisplay();
            this.zone["achievements"][player_id].updateDisplay();
            this.zone["hand"][player_id].updateDisplay();
            this.zone["safe"][player_id].updateDisplay();
        }
        for (let player_id in this.players) {
            for (let color = 0; color < 5; color++) {
                let zone = this.zone["board"][player_id][color];
                this.refreshSplay(zone, zone.splay_direction);
            }
        }
    }

    /**
     * Lay out junk card backs in the "Browse all cards" dialog as a multi-column grid (width-based).
     */
    refreshJunkZoneLayout(windowWidthOverride?: number) {
        if (!this.gamedatas.fourth_edition || !this.zone["junk"]?.["0"]) {
            return;
        }
        const junkZone = this.zone["junk"]["0"];
        const cardW = this.card_dimensions[junkZone.HTML_class].width;
        const dx = this.delta.junk.x;
        let refWidth = (windowWidthOverride ?? Math.max(dojo.window.getBox().w, 640)) - 180;
        const junkEl = $("junk");
        if (junkEl && junkEl.offsetParent !== null) {
            const pos = dojo.position(junkEl);
            if (pos.w > 80) {
                refWidth = pos.w;
            }
        }
        const junkCols = Math.max(4, Math.min(20, Math.floor((refWidth - cardW) / dx) + 1));
        this.num_cards_in_row.set("junk", junkCols);
        dojo.setStyle(junkZone.container_div, 'width', (cardW + (junkCols - 1) * dx) + "px");
        junkZone.updateDisplay();
    }

    ///////////////////////////////////////////////////
    //// Simple handler management system
    // this.on replace dojo.connect
    // this.off enables to disconnect the handler of one particular event on the object attached with this.on
    // this.restart enables to reconnect the last handler of one particular event

    on(filter: any, event: any, method: any) {
        let self = this;
        filter.forEach(
            function (node: any, index: any, arr: any) {
                if (node.last_handler === undefined) {
                    node.last_handler = {}
                }
                node.last_handler[event] = method;
                self.connect(node, event, method);
            }
        );
    }

    off(filter: any, event: any) {
        let self = this;
        filter.forEach(
            function (node: any, index: any, arr: any) {
                self.disconnect(node, event);
            }
        );
    }

    restart(filter: any, event: any) {
        let self = this;
        filter.forEach(
            function (node: any, index: any, arr: any) {
                self.connect(node, event, node.last_handler[event]);
            }
        );
    }

    ///////////////////////////////////////////////////
    //// Game & client states

    // onEnteringState: this method is called each time we are entering into a new game state.
    //                  You can use this method to perform some user interface changes at this moment.
    //
    public onEnteringState(stateName: string, args: any) {
        console.log('Entering state: ' + stateName)
        console.log(args)

        if (this.initializing) { // Here, do things that have to be done on setup but that cannot be done inside the function

            for (let player_id in this.players) { // Displaying player BGA scores
                this.bga.playerPanels.getScoreCounter(player_id).setValue(this.gamedatas.players[player_id].achievement_count); // BGA score = number of claimed achievements
                let tooltip_help = _("Number of achievements. ${n} needed to win").replace('${n}', this.gamedatas.number_of_achievements_needed_to_win.toString());
                this.addCustomTooltip('player_score_' + player_id, tooltip_help, "");
                this.addCustomTooltip('icon_point_' + player_id, tooltip_help, "");
            }

            // Now the game is really truly set up
            this.initializing = false;
        }

        // Things to do for all players
        switch (stateName) {
            case 'turn0':
                if (args.args.team_game) {
                    this.addToLog(args.args.messages[this.player_id]);
                }

                if (this.selected_card !== null) {
                    dojo.addClass(this.getCardHTMLId(this.selected_card.id, this.selected_card.age, this.selected_card.type, this.selected_card.is_relic, this.HTML_class.get("my_hand")!), 'selected')
                }
                break;
            case 'artifactPlayerTurn':
                this.destroyActionCard();
                this.givePlayerActionCard(this.getActivePlayerId(), 0);
                break;
            case 'playerTurn':
                this.destroyActionCard();
                this.givePlayerActionCard(this.getActivePlayerId(), args.args.action_number);
                break;
            case 'whoBegins':
                dojo.query(".selected").removeClass("selected");
                break;
            case 'dogmaEffect':
            case 'playerInvolvedTurn':
                // Highlight the current effect if visible
                dojo.query(args.args.JSCardEffectQuery).addClass("current_effect");
                break;
            case 'interPlayerInvolvedTurn':
            case 'interDogmaEffect':
                dojo.query(".current_effect").removeClass("current_effect");
                break;
            case 'gameEnd':
                // Set player panels for the last time properly
                let result = args.args && args.args.result;
                if (!result) {
                    break;
                }
                for (let p = 0; p < result.length; p++) {
                    let player_result = result[p];
                    let player_id = player_result.player;
                    let player_score = player_result.score;
                    let player_score_aux = player_result.score_aux;

                    // Gold star => BGA score: remove the tooltip which says that it's the number of achievements because it is not the case in end by score or by dogma and set the counter to its appropriate value
                    this.removeTooltip('player_score_' + player_id);
                    this.bga.playerPanels.getScoreCounter(player_id).setValue(player_score);

                    // Silver star => BGA tie breaker: remove the tooltip and set the counter to its appropriate value
                    this.removeTooltip('score_count_container_' + player_id);
                    this.counter["score"][player_id].setValue(player_score_aux);
                }
                break;
        }

        switch (stateName) {
            case 'playerInvolvedTurn':
            case 'interPlayerInvolvedTurn':
            case 'interactionStep':
            case 'interInteractionStep':
            case 'preSelectionMove':
            case 'interSelectionMove':
                let player_name = args.args.player_id == this.player_id ? args.args.player_name_as_you : args.args.player_name;
                $('pagemaintitletext').innerHTML = $('pagemaintitletext').innerHTML.replace('${player}', player_name);
                break;
        }

        // Is it a state I'm supposed to play?
        if (this.isCurrentPlayerActive()) {
            // I am supposed to play

            switch (stateName) {
                case 'turn0':
                    this.addTooltipsWithActionsToMyHand();
                    let cards_in_initial_hand = this.selectMyCardsInHand();
                    cards_in_initial_hand.addClass("clickable");
                    this.on(cards_in_initial_hand, 'onclick', 'action_clicForInitialMeld');
                    break;
                case 'artifactPlayerTurn':
                    this.addTooltipWithDogmaActionToMyArtifactOnDisplay(args.args._private.dogma_effect_info);
                    break;
                case 'promoteCardPlayerTurn':
                    if (!this.isInReplayMode()) {
                        this.my_forecast_verso_window!.show();
                    }
                    let max_age_to_promote = parseInt(args.args.max_age_to_promote);
                    // Make it possible to click or hover on the front of the cards in the forecast
                    this.addTooltipsWithActionsToMyForecast(max_age_to_promote);
                    let cards_in_forecast = this.selectMyCardsInForecast(max_age_to_promote);
                    cards_in_forecast.addClass("clickable");
                    this.on(cards_in_forecast, 'onclick', 'action_clickForPromote');
                    // Make it possible to click the backs of the cards in the forecast
                    let card_backs_in_forecast = this.selectMyCardBacksInForecast(max_age_to_promote);
                    card_backs_in_forecast.addClass("clickable");
                    this.on(card_backs_in_forecast, 'onclick', 'action_clickCardBackForPromote');
                    break;
                case 'dogmaPromotedPlayerTurn':
                    let card_id = parseInt(args.args.promoted_card_id);
                    let promoted_card = dojo.query("#board_" + this.player_id + " .item_" + card_id);
                    promoted_card.addClass("clickable");
                    this.on(promoted_card, 'onclick', 'action_clickForDogmaPromoted');
                    break;
                case 'playerTurn':
                    // Claimable standard achievements (achieve action)
                    if (args.args.claimable_standard_achievement_values.length > 0) {
                        let claimable_achievements = this.selectClaimableStandardAchievements(args.args.claimable_standard_achievement_values);
                        claimable_achievements.addClass("clickable");
                        this.on(claimable_achievements, 'onclick', 'action_clickCardBackForAchieve');
                    }

                    // Claimable secrets (achieve action)
                    if (args.args.claimable_secret_values.length > 0) {
                        let claimable_achievements = this.selectClaimableSecrets(args.args.claimable_secret_values);
                        claimable_achievements.addClass("clickable");
                        this.on(claimable_achievements, 'onclick', 'action_clickCardBackForAchieve');
                    }

                    // Top drawable card on deck (draw action)
                    let max_age = this.gamedatas.fourth_edition ? 11 : 10;
                    if (args.args.age_to_draw <= max_age) {
                        let drawable_card = this.selectDrawableCard(args.args.age_to_draw, args.args.type_to_draw);
                        drawable_card.addClass("clickable");
                        this.on(drawable_card, 'onclick', 'action_clicForDraw');
                    }

                    // Cards in hand (meld action)
                    let city_draw_type = args.args.city_draw_falls_back_to_other_type ? args.args.type_to_draw : 2;
                    this.addTooltipsWithActionsToMyHand(args.args._private.meld_info, args.args.age_to_draw, city_draw_type);
                    let cards_in_hand = this.selectMyCardsInHand();
                    cards_in_hand.addClass("clickable");
                    this.off(cards_in_hand, 'onclick'); // Remove possible stray handler from initial meld.
                    this.on(cards_in_hand, 'onclick', 'action_clickMeld');

                    // Artifact on display (meld action)
                    this.addTooltipWithMeldActionToMyArtifacts(args.args._private.meld_info, args.args.age_to_draw, city_draw_type);
                    let meldable_artifacts = this.gamedatas.fourth_edition ? this.selectArtifactsInMuseums() : this.selectArtifactOnDisplay();
                    meldable_artifacts.addClass("clickable");
                    this.on(meldable_artifacts, 'onclick', 'action_clickMeld');

                    // Cards on my board (dogma action)
                    let cards_on_my_board = this.selectTopCardsEligibleForDogma([this.player_id]);
                    this.addTooltipsWithActionsToBoard(cards_on_my_board, args.args._private.dogma_effect_info);
                    cards_on_my_board.addClass("clickable");
                    this.on(cards_on_my_board, 'onclick', 'action_clickDogma');

                    // Cards on non-adjacent board (dogma action)
                    let cards_on_non_adjacent_board = this.selectTopCardsEligibleForDogma(args.args._private.non_adjacent_player_ids);
                    this.addTooltipsWithActionsToBoard(cards_on_non_adjacent_board, args.args._private.dogma_effect_info);
                    cards_on_non_adjacent_board.addClass("clickable");
                    this.on(cards_on_non_adjacent_board, 'onclick', 'action_clickNonAdjacentDogma');

                    // Cards on board (endorse action)
                    // TODO(4E-CITIES): Make it possible to endorse dogmas on non-adjacent boards.
                    let endorsable_cards = this.selectMyTopCardsEligibleForEndorsedDogma(args.args._private.dogma_effect_info);
                    this.off(endorsable_cards, 'onclick');
                    endorsable_cards.addClass("can_endorse");
                    this.on(endorsable_cards, 'onclick', 'action_clickEndorse');

                    break;
                case 'selectionMove':
                    this.choose_two_colors = args.args.special_type_of_choice == 5; // choose_two_colors
                    this.choose_three_colors = args.args.special_type_of_choice == 9; // choose_three_colors
                    this.choose_integer = args.args.special_type_of_choice == 11; // choose_non_negative_integer
                    if (args.args.special_type_of_choice == 0) {
                        // Allowed selected cards by the server
                        let visible_selectable_cards = this.selectCardsFromList(args.args._private.visible_selectable_cards);
                        if (visible_selectable_cards !== null) {
                            visible_selectable_cards.addClass("clickable").addClass('mid_dogma');
                            this.on(visible_selectable_cards, 'onclick', 'action_clicForChoose');
                            if (!this.isInReplayMode()) {
                                if (args.args._private.must_show_score) {
                                    this.my_score_verso_window!.show();
                                }
                                if (args.args._private.must_show_forecast) {
                                    this.my_forecast_verso_window!.show();
                                }
                            }
                        }
                        let selectable_rectos = this.selectRectosFromList(args.args._private.selectable_rectos);
                        if (selectable_rectos !== null) {
                            selectable_rectos.addClass("clickable").addClass('mid_dogma');
                            this.on(selectable_rectos, 'onclick', 'action_clicForChooseRecto');
                            if (!this.isInReplayMode() && args.args._private.must_show_junk) {
                                this.click_open_junk_browsing_window();
                            }
                        }
                        if (args.args._private.show_all_cards_on_board) {
                            for (let color = 0; color < 5; color++) {
                                let zone = this.zone["board"][this.player_id][color];
                                this.refreshSplay(zone, zone.splay_direction, /*force_full_visible=*/ true);
                            }
                        }
                        // Add special warning to Tools to prevent the player from accidentally returning a 3 in the first
                        // part of the interaction in an attempt to draw 3 cards.
                        if (args.args.card_interaction == "1N1A" && parseInt(args.args.num_cards_already_chosen) == 0) {
                            let age_3s_in_hand = dojo.query("#hand_" + this.player_id + " > .card.age_3");
                            this.off(age_3s_in_hand, 'onclick');
                            this.on(age_3s_in_hand, 'onclick', 'action_clickForChooseFront');
                            let warning = _("Are you sure you want to return a ${age_3}? This won't allow you to draw three cards.").replace("${age_3}", this.square('N', 'age', 3));
                            age_3s_in_hand.forEach(function (card: any) {
                                dojo.attr(card, 'warning', warning);
                            });
                        }
                    } else if (args.args.special_type_of_choice == 6 /* choose_rearrange */) {
                        this.off(dojo.query('#change_display_mode_button'), 'onclick');
                        for (let color = 0; color < 5; color++) {
                            let zone = this.zone["board"][this.player_id][color];
                            this.refreshSplay(zone, zone.splay_direction, /*force_full_visible=*/ true); // Show all cards
                        }
                        this.publication_permutations_done = [];

                        let selectable_cards = this.selectAllCardsOnMyBoard();
                        selectable_cards.addClass("clickable").addClass('mid_dogma');
                        this.on(selectable_cards, 'onclick', 'publicationClicForMove');
                    } else if (args.args.special_type_of_choice == 13 /* choose_special_achievement */) {
                        this.buildSpecialAchievementSelectionWindow(args.args.available_special_achievements.map(Number), args.args.junked_special_achievements.map(Number));
                        this.click_open_special_achievement_selection_window();
                    }

                    if (args.args.color_pile !== null) { // The selection involves cards in a stack
                        this.color_pile = args.args.color_pile;
                        // Expand the color of all players which have selectable cards
                        let owners = args.args._private.visible_selectable_cards.map((card: any) => card.owner).filter((value, index, self) => self.indexOf(value) === index);
                        const self = this;
                        owners.forEach(function (owner) {
                            const zone = self.zone["board"][owner][self.color_pile!];
                            self.refreshSplay(zone, zone.splay_direction, /*force_full_visible=*/ true);
                        });
                    }

                    if (args.args.splay_direction !== null) {
                        // Update tooltips for cards of stacks that can be splayed
                        this.addTooltipsWithSplayingActionsToColorsOnMyBoard(args.args.splayable_colors, args.args.splayable_colors_in_clear, args.args.splay_direction, args.args.splay_direction_in_clear);
                    }

                    if ((args.args.can_pass || args.args.can_stop) && (args.args.special_type_of_choice == 0 || args.args.special_type_of_choice == 6 /* rearrange */) && args.args.splay_direction === null) {
                        $('pagemaintitletext').innerHTML += " " + _("or")
                    }
                    break;
            }
        } else {
            // I am not supposed to play
            switch (stateName) {
                case 'turn0':
                    this.addTooltipsWithActionsToMyHand();

                    let cards_in_hand = this.selectMyCardsInHand();
                    cards_in_hand.addClass("clickable");
                    this.on(cards_in_hand, 'onclick', 'action_clickForUpdatedInitialMeld');
                    break;
                case 'selectionMove':
                    // Add more information about the cards which can be selected
                    if (args.args.splay_direction !== null) {
                        let end_of_message: string[] = []
                        for (let i = 0; i < args.args.splayable_colors_in_clear.length; i++) {
                            if (args.args.splay_direction == 0) {
                                end_of_message.push(dojo.string.substitute(_("unsplay his ${cards}"), { 'cards': _(args.args.splayable_colors_in_clear[i]) }));
                            } else {
                                end_of_message.push(dojo.string.substitute(_("splay his ${cards} ${direction}"), { 'cards': _(args.args.splayable_colors_in_clear[i]), 'direction': _(args.args.splay_direction_in_clear) }));
                            }
                        }
                        $('pagemaintitletext').innerHTML += " " + end_of_message.join(", ");
                    }

                    // Add if the player can pass or stop
                    if (args.args.can_pass || args.args.can_stop) {
                        if (args.args.can_pass) {
                            $('pagemaintitletext').innerHTML += " " + _("or pass");
                        } else { // args.can_stop
                            $('pagemaintitletext').innerHTML += " " + _("or stop");
                        }
                    }
                    break;
            }
        }
    }

    // onLeavingState: this method is called each time we are leaving a game state.
    //                 You can use this method to perform some user interface changes at this moment.
    //
    public onLeavingState(stateName: string) {
        this.deactivateClickEvents(); // If this was not done after a click event (game replay for instance)

        // Was it a state I was supposed to play?
        if (this.isCurrentPlayerActive()) {
            // I was supposed to play

            switch (stateName) {
                case 'promoteCardPlayerTurn':
                    if (!this.isInReplayMode()) {
                        this.click_close_forecast_window();
                    }
                    this.addTooltipsWithoutActionsToMyForecast();
                    break;
                case 'playerTurn':
                    this.addTooltipsWithoutActionsToMyArtifacts();
                    this.addTooltipsWithoutActionsToMyHand();
                    this.addTooltipsWithoutActionsToMyBoard();
                // TODO(LATER): Figure out if this fallthrough is intentional or is a bug. Maybe this is causing https://boardgamearena.com/bug?id=13012.
                case 'selectionMove':
                    // Reset tooltips for board (in case there was a splaying choice)
                    this.addTooltipsWithoutActionsToMyBoard();
                    if (!this.isInReplayMode()) {
                        this.click_close_score_window();
                        this.click_close_forecast_window();
                        this.click_close_card_browsing_window();
                    }
                    for (let player_id in this.players) {
                        for (let color = 0; color < 5; color++) {
                            let zone = this.zone["board"][player_id][color];
                            this.refreshSplay(zone, zone.splay_direction, /*force_full_visible=*/ false);
                        }
                    }
            }
        }
    }

    // onUpdateActionButtons: in this method you can manage "action buttons" that are displayed in the
    //                        action status bar (ie: the HTML links in the status bar).
    //        
    public onUpdateActionButtons(stateName: string, args: any) {
        if (this.isCurrentPlayerActive()) {
            switch (stateName) {
                case 'relicPlayerTurn':
                    if (args.can_seize_to_hand) {
                        this.addActionButton("seize_relic_to_hand", _("Seize to Hand"), "action_clicForSeizeRelicToHand");
                    }
                    if (args.can_seize_to_achievements) {
                        this.addActionButton("seize_relic_to_achievements", _("Seize to Achievements"), "action_clicForSeizeRelicToAchievements");
                    }
                    this.addActionButton("pass_seize_relic", _("Pass"), "action_clicForPassSeizeRelic");
                    if (this.canShowCardTooltip(args.relic_id)) {
                        this.addCustomTooltipToClass("card_id_" + args.relic_id, this.getTooltipForCard(args.relic_id), "");
                    }
                    break;
                case 'artifactPlayerTurn':
                    if (this.selectArtifactOnDisplayIfEligibleForDogma().length == 1) {
                        if (this.gamedatas.fourth_edition) {
                            this.addActionButton("dogma_artifact", _("Dogma"), "action_clicForDogmaArtifact");
                        } else {
                            this.addActionButton("dogma_artifact", _("Dogma and Return"), "action_clicForDogmaArtifact");
                        }
                    }
                    if (!this.gamedatas.fourth_edition) {
                        this.addActionButton("return_artifact", _("Return"), "action_clicForReturnArtifact");
                    }
                    this.addActionButton("pass_artifact", _("Pass"), "action_clicForPassArtifact");
                    break;
                case 'promoteCardPlayerTurn':
                    if (!this.gamedatas.fourth_edition) {
                        this.addActionButton("pass_promote", _("Pass"), "action_clickForPassPromote");
                    }
                    break;
                case 'dogmaPromotedPlayerTurn':
                    this.addActionButton("dogma_promoted", _("Dogma"), "action_clickForDogmaPromoted");
                    this.addActionButton("pass_dogma_promoted", _("Pass"), "action_clickForPassDogmaPromoted");
                    break;
                case 'playerTurn':
                    // Red buttons for claimable standard achievements and secrets
                    for (let i = 0; i < args.claimable_standard_achievement_values.length; i++) {
                        let age = args.claimable_standard_achievement_values[i];
                        let HTML_id = "achieve_standard_" + age;
                        this.addActionButton(HTML_id, _("Achieve ${age}").replace("${age}", this.square('N', 'age', age)), "action_clickButtonForAchieveStandardAchievement");
                        dojo.removeClass(HTML_id, 'bgabutton_blue');
                        dojo.addClass(HTML_id, 'bgabutton_red');
                    }
                    for (let i = 0; i < args.claimable_secret_values.length; i++) {
                        let age = args.claimable_secret_values[i];
                        let HTML_id = "achieve_secret_" + age;
                        this.addActionButton(HTML_id, _("Achieve ${age} from safe").replace("${age}", this.square('N', 'age', age)), "action_clickButtonForAchieveSecret");
                        dojo.removeClass(HTML_id, 'bgabutton_blue');
                        dojo.addClass(HTML_id, 'bgabutton_red');
                    }

                    // Blue buttons for draw action (or red if taking this action would finish the game)
                    let max_age = this.gamedatas.fourth_edition ? 11 : 10;
                    if (args.age_to_draw <= max_age) {
                        this.addActionButton("take_draw_action", _("Draw a ${age}").replace("${age}", this.square('N', 'age', args.age_to_draw, 'type_' + args.type_to_draw)), "action_clicForDraw");
                    }
                    else {
                        this.addActionButton("take_draw_action", _("Finish the game (attempt to draw above ${age_10})").replace('${age_10}', this.square('N', 'age', max_age)), "action_clicForDraw")
                    }
                    dojo.place("<span class='extra_text'> , " + _("meld or dogma") + "</span>", "take_draw_action", "after")
                    break;
                case 'selectionMove':
                    let splay_choice = args.splay_direction !== null;
                    let last_button_id: string | null = null;
                    if (args.special_type_of_choice == 11 /* choose_non_negative_integer */) {
                        this.addActionButton("decrease_integers", "<<", "action_clickButtonToDecreaseIntegers");
                        dojo.removeClass("decrease_integers", 'bgabutton_blue');
                        dojo.addClass("decrease_integers", 'bgabutton_red');
                        let default_integer = parseInt(args.default_integer);
                        if (default_integer == 0) {
                            dojo.byId('decrease_integers').style.display = 'none';
                        }
                        for (let i = 0; i < 6; i++) {
                            this.addActionButton("choice_" + i, String(default_integer + i), "action_clicForChooseSpecialOption");
                        }
                        last_button_id = "choice_5";
                        this.addActionButton("increase_integers", ">>", "action_clickButtonToIncreaseIntegers");
                        dojo.removeClass("increase_integers", 'bgabutton_blue');
                        dojo.addClass("increase_integers", 'bgabutton_red');
                    } else if (args.special_type_of_choice == 13 /* choose_special_achievement */) {
                        this.addActionButton("choice_0", _("Select"), "click_open_special_achievement_selection_window");
                        last_button_id = "choice_0";
                    } else if (args.special_type_of_choice != 0 && args.special_type_of_choice != 6) {
                        // Add a button for each available options
                        for (let i = 0; i < args.options.length; i++) {
                            let option = args.options[i];
                            this.addActionButton(
                                "choice_" + option.value,
                                this.format_string_recursive(_(option.text), {
                                    'age': option.age, // Used by cards like Evolution
                                    'name': option.name, // Used by cards like Karaoke
                                    'splay_direction': option.splay_direction, // Used by cards like Sunglasses
                                    'color': option.color, // Used by cards like Sunglasses
                                    'card': option.card, // Used by cards like Scissors
                                    'i18n': option.i18n,
                                }
                                ), "action_clicForChooseSpecialOption")
                            // A choice can repeat the same card name (for example, Meld or Score).
                            // Each occurrence needs its own ID before registering its tooltip.
                            dojo.query("#choice_" + option.value + " .card_name").forEach((node: HTMLElement, index: number) => {
                                let match = node.className.match(/(?:^|\s)card_id_(\d+)(?:\s|$)/);
                                if (match && this.canShowCardTooltip(Number(match[1]))) {
                                    node.id = "choice_" + option.value + "_card_" + index;
                                    this.addCustomTooltip(node.id, this.getTooltipForCard(Number(match[1])), "");
                                }
                            });
                        }
                        last_button_id = "choice_" + args.options[args.options.length - 1].value;
                    } else if (splay_choice) {
                        // Add button for splaying choices
                        for (let i = 0; i < args.splayable_colors.length; i++) {
                            if (i > 0) {
                                dojo.place("<span class='extra_text'> ,</span>", "splay_" + args.splayable_colors[i - 1], "after")
                            }
                            if (args.splay_direction == 0) {
                                this.addActionButton(
                                    "splay_" + args.splayable_colors[i],
                                    dojo.string.substitute(_("Unsplay your ${cards}"),
                                        {
                                            'cards': _(args.splayable_colors_in_clear[i])
                                        }
                                    ),
                                    "action_clicForSplay"
                                );
                            } else {
                                this.addActionButton(
                                    "splay_" + args.splayable_colors[i],
                                    dojo.string.substitute(_("Splay your ${cards} ${direction}"),
                                        {
                                            'cards': _(args.splayable_colors_in_clear[i]),
                                            'direction': _(args.splay_direction_in_clear)
                                        }
                                    ),
                                    "action_clicForSplay"
                                );
                            }
                        }
                        last_button_id = "splay_" + args.splayable_colors[args.splayable_colors.length - 1];
                    }

                    // Add a button if I can pass or stop
                    if (args.can_pass || args.can_stop) {
                        if (last_button_id != null) {
                            dojo.place("<span class='extra_text'> " + _("or") + "</span>", last_button_id, "after")
                        }
                        let action = args.can_pass ? "pass" : "stop";
                        let message = args.can_pass ? _("Pass") : _("Stop");
                        this.addActionButton(action, message, "action_clicForPassOrStop");
                    }
                    break;
            }
        }
    }

    ///////////////////////////////////////////////////
    //// Utility methods

    /*
    
        Here, you can defines some utility methods that you can use everywhere in your javascript
        script.
    
    */

    addToLog(message: any) {
        let HTML = dojo.string.substitute('<div class="log" style="height: auto; display: block; color: rgb(0, 0, 0);"><div class="roundedbox">${msg}</div></div>',
            { 'msg': message })
        dojo.place(HTML, $('logs'), 'first')
    }

    startActionTimer(buttonId: string, time: number, callback: Function, callbackParam = null) {
        let button = $(buttonId);
        let isReadOnly = this.isReadOnly();
        if (button == null || isReadOnly) {
            return;
        }

        this._actionTimerLabel = button.innerHTML;
        this._actionTimerSeconds = time + 1;
        this._callback = callback;
        this._callbackParam = callbackParam;
        this._actionTimerFunction = () => {
            let button = $(buttonId);
            if (button == null) {
                this.stopActionTimer();
            } else if (this._actionTimerSeconds-- > 1) {
                button.innerHTML = this._actionTimerLabel + ' (' + this._actionTimerSeconds + ')';
            } else {
                button.innerHTML = this._actionTimerLabel;
                this._callback(this._callbackParam);
                this.stopActionTimer();
            }
        };
        this._actionTimerFunction();
        this._actionTimerId = window.setInterval(this._actionTimerFunction, 1000);
    }

    stopActionTimer() {
        if (this._actionTimerId != undefined) {
            window.clearInterval(this._actionTimerId);
            delete this._actionTimerId;
        }
    }

    addButtonForViewFull() {
        let button_text = this.view_full ? this.text_for_view_full : this.text_for_view_normal;

        let player_id = this.player_id;
        if (this.isSpectator) {
            let player_panel = dojo.query(".player:nth-of-type(1)")[0];
            player_id = dojo.attr(player_panel, 'id').substr(7); // Get the first player (on top)
        }

        let button = this.format_string_recursive("<i id='change_view_full_button' class='bgabutton bgabutton_gray'>${button_text}</i>", { 'button_text': button_text, 'i18n': ['button_text'] });

        dojo.place(button, 'name_' + player_id, 'after');
        this.addCustomTooltip('change_view_full_button', '<p>' + _('Use this to look at all the cards on the board.') + '</p>', "")
        this.on(dojo.query('#change_view_full_button'), 'onclick', 'toggle_view');
    }

    addButtonForSplayMode() {
        let button_text = this.display_mode ? this.text_for_expanded_mode : this.text_for_compact_mode;
        let arrows = this.display_mode ? this.arrows_for_expanded_mode : this.arrows_for_compact_mode;

        let button = this.format_string_recursive("<i id='change_display_mode_button' class='bgabutton bgabutton_gray'>${arrows} ${button_text}</i>", { 'arrows': arrows, 'button_text': button_text, 'i18n': ['button_text'] });

        dojo.place(button, 'change_view_full_button', 'after');
        this.addCustomTooltip('change_display_mode_button', '<p>' + _('<b>Expanded mode:</b> the splayed stacks are displayed like in real game, to show which icons are made visible.') + '</p>' +
            '<p>' + _('<b>Compact mode:</b> the splayed stacks are displayed with minimum offset, to save space.') + '</p>', "")

        this.disableButtonForSplayMode(); // Disabled by default
    }

    disableButtonForSplayMode() {
        let change_display_mode_button = dojo.query('#change_display_mode_button');
        this.off(change_display_mode_button, 'onclick');
        change_display_mode_button.addClass('disabled');
    }

    enableButtonForSplayMode() {
        let change_display_mode_button = dojo.query('#change_display_mode_button');
        this.on(change_display_mode_button, 'onclick', 'toggle_displayMode');
        change_display_mode_button.removeClass('disabled');
    }

    buildSpecialAchievementSelectionWindow(availableIDs: number[], junkedIDs: number[]) {
        let content = "<div id='special_achievement_selections'>";
        // NOTE: We use getSpecialAchievementIds because we want to display them in the same order that we use in the card browser
        this.getSpecialAchievementIds().forEach(card_id => {
            const currentlyAvailable = availableIDs.includes(card_id);
            if (!currentlyAvailable && !junkedIDs.includes(card_id)) {
                return; // Skip this card if a player has claimed it
            }
            let card_data = this.cards[card_id];
            let name = _(card_data.name).toUpperCase();
            let text = `<b>${name}</b>: ${this.parseForRichedText(_(card_data.condition_for_claiming), 'in_tooltip')}`;
            if (card_data.alternative_condition_for_claiming != null) {
                text += ` ${this.parseForRichedText(_(card_data.alternative_condition_for_claiming), 'in_tooltip')}`;
            }
            content += `<div class="special_achievement_selection">`;
            content += `<div class="special_achievement_icon"><div class="item_${card_id} age_null S card"></div></div>`;
            content += `<div class="special_achievement_text">${text}</div>`
            if (currentlyAvailable) {
                content += `<div><a id='select_special_achievement_${card_id}' class='bgabutton bgabutton_blue select_special_achievement_button' card_id='${card_id}'>${_("Junk")}</a></div>`;
            } else {
                content += `<div><a id='select_special_achievement_${card_id}' class='bgabutton bgabutton_blue select_special_achievement_button' card_id='${card_id}'>${_("Unjunk")}</a></div>`;
            }
            content += `</div></br>`;
        });
        content += `</div>`;
        this.special_achievement_selection_window!.attr("content", `${content}<a id='close_special_achievement_selection_button' class='bgabutton bgabutton_blue'>${_("Close")}</a>`);
        this.on(dojo.query('#close_special_achievement_selection_button'), 'onclick', 'click_close_special_achievement_selection_window');
        availableIDs.forEach(card_id => {
            this.on(dojo.query(`#select_special_achievement_${card_id}`), 'onclick', 'action_chooseSpecialAchievement');
        });
        junkedIDs.forEach(card_id => {
            this.on(dojo.query(`#select_special_achievement_${card_id}`), 'onclick', 'action_chooseSpecialAchievement');
        });
    }

    click_open_special_achievement_selection_window() {
        this.special_achievement_selection_window!.show();
    }

    click_close_special_achievement_selection_window() {
        this.special_achievement_selection_window!.hide();
    }

    addButtonForBrowsingCards() {
        // Build button
        let button_text = _("Browse all cards");
        let button = this.format_string_recursive("<i id='browse_all_cards_button' class='bgabutton bgabutton_gray'>${button_text}</i>", { 'button_text': button_text, 'i18n': ['button_text'] });
        dojo.place(button, 'change_display_mode_button', 'after');
        this.addCustomTooltip('browse_all_cards_button', '<p>' + _('Browse the full list of cards, including special achievement.') + '</p>', "")

        // Build popup box
        let ids = this.getSpecialAchievementIds();
        // TODO(FIGURES): Add special achievements.
        let content = "";

        content += "<div id='browse_cards_buttons_row_1'>";
        content += "<div class='browse_cards_button bgabutton bgabutton_gray' id='browse_cards_type_0'>" + _("Base Set") + "</div>";
        if (this.gamedatas.artifacts_expansion_enabled) {
            content += "<div class='browse_cards_button bgabutton bgabutton_gray' id='browse_cards_type_1'>" + _("Artifacts") + "</div>";
        }
        if (this.gamedatas.cities_expansion_enabled) {
            content += "<div class='browse_cards_button bgabutton bgabutton_gray' id='browse_cards_type_2'>" + _("Cities") + "</div>";
        }
        if (this.gamedatas.echoes_expansion_enabled) {
            content += "<div class='browse_cards_button bgabutton bgabutton_gray' id='browse_cards_type_3'>" + _("Echoes") + "</div>";
        }
        // TODO(FIGURES): Add button for Figures.
        if (this.gamedatas.unseen_expansion_enabled) {
            content += "<div class='browse_cards_button bgabutton bgabutton_gray' id='browse_cards_type_5'>" + _("Unseen") + "</div>";
        }
        content += "<div class='browse_cards_button bgabutton bgabutton_gray selected' id='browse_special_achievements'>" + _("Special Achievements") + "</div>";
        if (this.gamedatas.fourth_edition) {
            content += "<div class='browse_cards_button bgabutton bgabutton_gray' id='browse_junk'>" + _("Junk") + "</div>";
        }
        content += "</div>";

        content += "<div id='browse_cards_buttons_row_2'>";
        for (let age = 1; age <= 11; age++) {
            if (age < 11 || this.gamedatas.fourth_edition) {
                content += "<div class='browse_cards_button bgabutton bgabutton_gray' id='browse_cards_age_" + age + "'>" + age + "</div>";
            }
        }
        if (this.gamedatas.relics_enabled) {
            content += "<div class='browse_cards_button bgabutton bgabutton_gray' id='browse_relics'>" + _("Relics") + "</div>";
        }
        content += "</div>";
        content += "<div id='browse_card_summaries'></div>";
        content += "<div id='junk'></div>";

        content += "<div id='special_achievement_summaries'>";
        for (let i = 0; i < ids.length; i++) {
            let card_id = ids[i];
            let card_data = this.cards[card_id];

            let name = _(card_data.name).toUpperCase();
            let text = `<b>${name}</b>: ${this.parseForRichedText(_(card_data.condition_for_claiming), 'in_tooltip')}`;
            if (card_data.alternative_condition_for_claiming != null) {
                text += ` ${this.parseForRichedText(_(card_data.alternative_condition_for_claiming), 'in_tooltip')}`;
            }
            content += `<div id="special_achievement_summary_${card_id}" class="special_achievement_summary">`;
            content += `<div class="special_achievement_icon"><div class="item_${card_id} age_null S card"></div><div class="special_achievement_status"></div></div>`;
            content += `<div class="special_achievement_text">${text}</div>`
            content += `</div></br>`;
        }
        content += `</div>`;
        this.card_browsing_window!.attr("content", content + "<a id='close_card_browser_button' class='bgabutton bgabutton_blue'>" + _("Close") + "</a>");
        dojo.byId('browse_cards_buttons_row_2').style.display = 'none';
        dojo.byId('junk').style.display = 'none';

        if (this.isInReplayMode()) {
            // The framework destroys popins when stepping through replays, so the junk zone's container must live outside of the popin in order to survive.
            dojo.place('junk', dojo.body());
        }

        // Make everything clickable
        this.on(dojo.query('#browse_all_cards_button'), 'onclick', 'click_open_card_browsing_window');
        this.on(dojo.query('#close_card_browser_button'), 'onclick', 'click_close_card_browsing_window');
        this.on(dojo.query('.browse_cards_button:not(#browse_special_achievements):not(#browse_junk)'), 'onclick', 'click_browse_cards');
        if (this.gamedatas.fourth_edition) {
            this.on(dojo.query('#browse_junk'), 'onclick', 'click_browse_junk');
        }
        this.on(dojo.query('#browse_special_achievements'), 'onclick', 'click_browse_special_achievements');
    }

    refreshSpecialAchievementProgression() {
        // Don't check special achievement progress if this is a spectator
        if (this.isSpectator) {
            return;
        }

        // Refresh progression towards the player achieving the special achievements
        let self = this;
        dojo.query(".special_achievement_summary").forEach(function (node) {
            let id = parseInt(node.id.substring(node.id.lastIndexOf('_') + 1));
            let numerator = -1;
            let denominator = -1;

            // Skip calculation if the special achievement is already claimed
            if (dojo.query(`#special_achievement_summary_${id}.unclaimed`).length == 1) {
                switch (id) {
                    case 105:
                        // Empire: three or more icons of the six main icon types
                        numerator = 0;
                        denominator = 6;
                        for (let i = 1; i <= 6; i++) {
                            if (self.counter["resource_count"][self.player_id][i].getValue() >= 3) {
                                numerator++;
                                if (numerator === 6) {
                                    break;
                                }
                            }
                        }
                        break;

                    case 106:
                        // Monument:
                        if (self.gamedatas.fourth_edition) {
                            // at least four top cards with a demand effect
                            numerator = 0;
                            for (let i = 0; i < 5; i++) {
                                let items = self.zone["board"][self.player_id][i].items;
                                if (items.length > 0) {
                                    let top_card_id = self.getCardIdFromHTMLId(items[items.length - 1].id);
                                    let top_card = self.cards[top_card_id];
                                    if (top_card.has_demand) {
                                        numerator++;
                                    }
                                }
                            }
                            denominator = 4;
                        } else {
                            // tuck six or score six cards during a single turn
                            numerator = Math.max(self.number_of_tucked_cards, self.number_of_scored_cards);
                            denominator = 6;
                        }
                        break;

                    case 107:
                        // Wonder: five colors on your board, and each is splayed either up, right, or aslant
                        numerator = 0;
                        denominator = 5;
                        for (let i = 0; i < 5; i++) {
                            let splay_direction = self.zone["board"][self.player_id][i].splay_direction;
                            if (splay_direction >= 2) {
                                numerator++;
                            }
                        }
                        break;

                    case 108:
                        // World: twelve or more visible [EFFICIENCY] on your board
                        numerator = self.counter["resource_count"][self.player_id][6].getValue();
                        denominator = 12;
                        break;

                    case 109:
                        // Universe: five top cards, and each is of value 8 or higher
                        numerator = 0;
                        denominator = 5;
                        for (let i = 0; i < 5; i++) {
                            let items = self.zone["board"][self.player_id][i].items;
                            if (items.length > 0) {
                                let top_card_id = self.getCardIdFromHTMLId(items[items.length - 1].id);
                                let top_card = self.cards[top_card_id];
                                if (top_card.age >= 8) {
                                    numerator++;
                                }
                            }
                        }
                        break;

                    case 435:
                        // Wealth: eight or more bonuses visible on your board
                        numerator = 0;
                        denominator = 8;
                        for (let i = 0; i < 5; i++) {
                            let pile_zone = self.zone["board"][self.player_id][i];
                            numerator += self.getVisibleBonusIconsInPile(pile_zone.items, pile_zone.splay_direction).length;
                        }
                        break;

                    case 436:
                        // Destiny: five cards in your forecast (7 in earlier editions)
                        numerator = self.zone["forecast"][self.player_id].items.length;
                        denominator = self.gamedatas.fourth_edition ? 5 : 7;
                        break;

                    case 437:
                        // Heritage: eight or more hex icons visible in one color
                        numerator = 0;
                        denominator = 8;
                        for (let i = 0; i < 5; i++) {
                            let pile_zone = self.zone["board"][self.player_id][i];
                            let num_icons = self.countVisibleIconsInPile(pile_zone.items, pile_zone.splay_direction, 0 /* hex icon */);
                            if (num_icons > numerator) {
                                numerator = num_icons;
                            }
                        }
                        break;

                    case 438:
                        // History: a color with four or more visible echo effects
                        numerator = 0;
                        denominator = 4;
                        for (let i = 0; i < 5; i++) {
                            let pile_zone = self.zone["board"][self.player_id][i];
                            let num_icons = self.countVisibleIconsInPile(pile_zone.items, pile_zone.splay_direction, 10 /* echo icon */);
                            if (num_icons > numerator) {
                                numerator = num_icons;
                            }
                        }
                        break;

                    case 439:
                        // Supremacy: three icons or more of the same icon type visible in each of four different colors
                        numerator = 0;
                        denominator = 4;
                        for (let icon = 1; icon <= 7; icon++) {
                            let num_piles = 0;
                            for (let color = 0; color < 5; color++) {
                                let pile_zone = self.zone["board"][self.player_id][color];
                                if (self.countVisibleIconsInPile(pile_zone.items, pile_zone.splay_direction, icon) >= 3) {
                                    num_piles++;
                                }
                            }
                            if (num_piles > numerator) {
                                numerator = num_piles;
                            }
                        }
                        break;

                    case 595:
                        // Confidence: top card on your board of value 5 or higher and four or more secrets
                        numerator = 0;
                        denominator = 5;
                        for (let color = 0; color < 5; color++) {
                            let pile_zone = self.zone["board"][self.player_id][color];
                            if (pile_zone.items.length > 0) {
                                let top_card_id = self.getCardIdFromHTMLId(pile_zone.items[pile_zone.items.length - 1].id);
                                if (self.cards[top_card_id].age >= 5) {
                                    numerator++;
                                    break;
                                }
                            }
                        }
                        let safe_zone = self.zone["safe"][self.player_id];
                        numerator += Math.min(4, safe_zone.items.length);
                        break;

                    case 596:
                        // Zen: top card on your board of value 6 or higher and no top card on your board of odd value
                        numerator = 0;
                        denominator = 2;
                        let value_6_or_higher = false;
                        let has_odd_value = false;
                        for (let color = 0; color < 5; color++) {
                            let pile_zone = self.zone["board"][self.player_id][color];
                            if (pile_zone.items.length > 0) {
                                let top_card_id = self.getCardIdFromHTMLId(pile_zone.items[pile_zone.items.length - 1].id);
                                let top_card = self.cards[top_card_id];
                                if (top_card.age >= 6 && !value_6_or_higher) {
                                    value_6_or_higher = true;
                                }
                                if (top_card.age % 2 === 1 && !has_odd_value) {
                                    has_odd_value = true;
                                }
                            }
                        }
                        if (value_6_or_higher) {
                            numerator++;
                        }
                        if (!has_odd_value) {
                            numerator++;
                        }
                        break;

                    case 597:
                        // Anonymity: top card on your board of value 7 or higher and no standard achievements
                        numerator = 1;
                        denominator = 2;
                        for (let color = 0; color < 5; color++) {
                            let pile_zone = self.zone["board"][self.player_id][color];
                            if (pile_zone.items.length > 0) {
                                let top_card_id = self.getCardIdFromHTMLId(pile_zone.items[pile_zone.items.length - 1].id);
                                if (self.cards[top_card_id].age >= 7) {
                                    numerator++;
                                    break;
                                }
                            }
                        }
                        let achievements_zone = self.zone["achievements"][self.player_id];
                        for (let i = 0; i < achievements_zone.items.length; i++) {
                            let item = achievements_zone.items[i];
                            let item_age = self.getCardAgeFromHTMLId(item.id);
                            if (!isNaN(item_age)) {
                                numerator--;
                                break;
                            }
                        }
                        break;

                    case 598:
                        // Folklore: top card on your board of value 8 or higher and no factories on your board
                        numerator = 0;
                        denominator = 2;
                        let value_8_or_higher = false;
                        for (let color = 0; color < 5; color++) {
                            let pile_zone = self.zone["board"][self.player_id][color];
                            if (pile_zone.items.length > 0) {
                                let top_card_id = self.getCardIdFromHTMLId(pile_zone.items[pile_zone.items.length - 1].id);
                                if (self.cards[top_card_id].age >= 8 && !value_8_or_higher) {
                                    numerator++;
                                    value_8_or_higher = true;
                                    break;
                                }
                            }
                        }
                        if (self.counter["resource_count"][self.player_id][5].getValue() == 2) {
                            numerator++;
                        }
                        break;

                    case 599:
                        // Mystery: top card on your board of value 9 or higher and fewer than five colors on your board
                        numerator = 0;
                        denominator = 2;
                        let value_9_or_higher = false;
                        let num_colors = 0;
                        for (let color = 0; color < 5; color++) {
                            let pile_zone = self.zone["board"][self.player_id][color];
                            if (pile_zone.items.length > 0) {
                                num_colors++;
                                let top_card_id = self.getCardIdFromHTMLId(pile_zone.items[pile_zone.items.length - 1].id);
                                if (self.cards[top_card_id].age >= 9 && !value_9_or_higher) {
                                    numerator++;
                                    value_9_or_higher = true;
                                }
                            }
                        }
                        if (num_colors < 5) {
                            numerator++;
                        }
                        break;

                }
            }
            dojo.query(`#special_achievement_summary_${id} .special_achievement_status`)[0].innerHTML = (numerator >= 0 && denominator > 0) ? `${numerator}/${denominator}` : "";
        });
    }

    getSpecialAchievementIds(): number[] {
        let ids = [106, 105, 108, 107, 109];
        if (this.gamedatas.cities_expansion_enabled) {
            ids.push(325, 326, 327, 328, 329);
        }
        if (this.gamedatas.echoes_expansion_enabled) {
            ids.push(439, 436, 435, 437, 438);
        }
        if (this.gamedatas.unseen_expansion_enabled) {
            ids.push(595, 596, 597, 598, 599);
        }
        return ids;
    }

    refreshForecastCounts() {
        for (let player_id in this.players) {
            if (this.gamedatas.fourth_edition) {
                const numerator = this.zone["forecast"][player_id].items.length;
                let denominator = 5;
                for (let i = 0; i < 5; i++) {
                    let splay_direction = this.zone["board"][player_id][i].splay_direction;
                    if (splay_direction > 0) {
                        denominator = Math.min(denominator, 5 - splay_direction);
                    }
                }
                dojo.byId(`forecast_text_${player_id}`).innerHTML = `Forecast<br/>(${numerator}/${denominator})`;
            } else {
                dojo.byId(`forecast_text_${player_id}`).innerHTML = `Forecast`;
            }
        }
    }

    refreshAchievementsCounts() {
        for (let player_id in this.players) {
            const numerator = this.zone["achievements"][player_id].items.length;
            const denominator = this.gamedatas.number_of_achievements_needed_to_win;
            dojo.byId(`achievements_text_${player_id}`).innerHTML = `Achievements<br/>(${numerator}/${denominator})`;
        }
    }

    refreshSafeCounts() {
        for (let player_id in this.players) {
            const numerator = this.zone["safe"][player_id].items.length;
            let denominator = 5;
            for (let i = 0; i < 5; i++) {
                let splay_direction = this.zone["board"][player_id][i].splay_direction;
                if (splay_direction > 0) {
                    denominator = Math.min(denominator, 5 - splay_direction);
                }
            }
            dojo.byId(`safe_text_${player_id}`).innerHTML = `Safe<br/>(${numerator}/${denominator})`;
        }
    }

    /*
    * Id management
    */
    uniqueId() {
        return ++this.incremental_id;
    }

    uniqueIdForCard(age: number, type: number, is_relic) {
        // We need to multiply by a large number like 1000 to avoid colliding with the IDs of real cards
        return ((this.uniqueId() * 1000 + age) * 6 + type) * 2 + parseInt(is_relic);
    }

    /*
    * Icons and little stuff
    */

    square(size: string, type: string, key: string | number, context: string | null = null) {
        let age: string | null = null;
        let agetype: string | null = null;
        if (type === 'age') {
            age = String(key);
            agetype = type;
        }
        let ret = `<span class='square ${size}`;
        if (agetype !== null) {
            ret += " " + agetype;
        }
        ret += ` ${type}_${key}`;
        if (context !== null) {
            ret += " " + context;
        }
        ret += "'>"
        if (age !== null) {
            ret += " " + age;
        }
        ret += "</span>";
        return ret;
    }

    all_icons(max_icon: number, type: string) {
        var str = '';
        for (var i = 1; i <= max_icon; i++) {
            if (i > 1) {
                str += '&nbsp';
            }
            str += `<span class='icon_${i} square ${type}'></span>`;
        }
        return str;
    }

    /*
        * Tooltip management
        */
    shapeTooltip(help_HTML: string, action_HTML: string) {
        let help_string_passed = help_HTML != "";
        let action_string_passed = action_HTML != "";
        let HTML = "<table class='tooltip'>";
        if (help_string_passed) {
            HTML += "<tr><td>" + this.square('basic', 'icon', 'help', 'in_tooltip') + "</td><td class='help in_tooltip'>" + help_HTML + "</td></tr>";
        }
        if (action_string_passed) {
            HTML += "<tr><td>" + this.square('basic', 'icon', 'action', 'in_tooltip') + "</td><td class='action in_tooltip'>" + action_HTML + "</td></tr>";
        }
        HTML += "</table>"
        return HTML;
    }

    addCustomTooltip(nodeId: string, help_HTML: string, action_HTML: string) {
        // TODO(LATER): Pass 0 instead of undefined when using a desktop so that tooltips are faster.
        this.addTooltipHtml(nodeId, this.shapeTooltip(help_HTML, action_HTML), undefined);
    }

    addCustomTooltipToClass(cssClass: string, help_HTML: string, action_HTML: string) {
        // TODO(LATER): Pass 0 instead of undefined when using a desktop so that tooltips are faster.
        this.addTooltipHtmlToClass(cssClass, this.shapeTooltip(help_HTML, action_HTML), undefined);
    }

    addTooltipForCard(card) {
        let zone = this.getZone(card['location'], card.owner, card.type, card.age, card.color);

        // The score pile and forecast are a special case because both the front and back are rendered
        if (card.owner == this.player_id && (card.location == 'score' || card.location == 'forecast')) {
            let front_HTML_id = this.getCardHTMLId(card.id, card.age, card.type, card.is_relic, 'M card');
            this.addCustomTooltip(front_HTML_id, this.getTooltipForCard(card.id), "");
            let back_id = this.getCardIdFromPosition(zone, card.position, card.age, card.type, card.is_relic);
            let back_HTML_id = this.getCardHTMLId(back_id, card.age, card.type, card.is_relic, 'S recto');
            this.addCustomTooltip(back_HTML_id, this.getTooltipForCard(card.id), "");
            return;
        }

        let HTML_class = isFountain(card.id) || isFlag(card.id) ? 'S recto' : zone.HTML_class;
        let HTML_id = this.getCardHTMLId(card.id, card.age, card.type, card.is_relic, HTML_class);
        // Special achievement
        if (isMuseum(card.id) && card.location === 'museums' && card.owner != 0) {
            // No tooltip
        } else if (card.age === null) {
            this.addCustomTooltip(HTML_id, this.getSpecialAchievementText(card), "");
        } else {
            this.addCustomTooltip(HTML_id, this.getTooltipForCard(card.id), "");
        }
    }

    getTooltipForCard(card_id: number) {
        if (this.saved_HTML_cards[card_id] === undefined) {
            let card = this.cards[card_id];
            this.saved_HTML_cards[card_id] = this.createCard(card_id, card.age, card.type, card.is_relic, "L card", card);
        }
        return this.saved_HTML_cards[card_id];
    }

    addTooltipForStandardAchievement(card) {
        let zone = this.getZone(card['location'], card.owner, card.type, card.age);
        let id = this.getCardIdFromPosition(zone, card.position, card.age, card.type, card.is_relic);
        let HTML_id = this.getCardHTMLId(id, card.age, card.type, card.is_relic, zone.HTML_class);

        // TODO(LATER): Update this tooltip when a player already has at least one of this age achieved.
        let condition_for_claiming = dojo.string.substitute(_('You can take an action to claim this age if you have at least ${n} points in your score pile and at least one top card of value equal or higher than ${age} on your board.'), { 'age': this.square('N', 'age', card.age), 'n': 5 * card.age });
        this.addCustomTooltip(HTML_id, "<div class='under L_recto'>" + condition_for_claiming + "</div>", '');
    }

    createAdjustedContent(content: string, HTML_class: string, size: string, font_max: number, div_id: string = ''): string {
        // Create temporary DOM element to experiment with
        const tempParentId = 'temp_parent';
        const tempId = 'temp';
        const tempDiv = `<div id='${tempParentId}' class='${HTML_class} ${size}'><span id='${tempId}'>${content}</span></div>`;
        dojo.place(tempDiv, dojo.body());

        // Determine the largest possible font without overflowing the container
        const elementParent = $(tempParentId);
        const element = $(tempId);
        let font_size = font_max;
        while (font_size >= 2) {
            if (font_size < font_max) {
                dojo.removeClass(element, 'font_size_' + (font_size + 1));
            }
            dojo.addClass(element, 'font_size_' + font_size);
            const elementWidth = dojo.position(element).w;
            const elementParentWidth = dojo.position(elementParent).w;
            const elementHeight = dojo.position(element).h;
            const elementParentHeight = dojo.position(elementParent).h;
            if (elementWidth <= elementParentWidth && elementHeight <= elementParentHeight) {
                break;
            }
            font_size--;
        }
        dojo.destroy(elementParent);

        return `<div id='${div_id}' class='${HTML_class} ${size}'><span class='font_size_${font_size}'>${content}</span></div>`;
    }

    createDogmaEffectText(text: string, dogma_symbol: number, size: string, color: number, shade: string, other_classes: string) {
        return `<div class='effect ${size} ${shade} ${other_classes}'><span class='dogma_symbol color_${color} ${size} icon_${dogma_symbol}'></span><span class='effect_text ${shade} ${size}'>${this.parseForRichedText(text, size)}<span></div>`;
    }

    parseForRichedText(text: string, size: string): string {
        if (text == null) {
            return '';
        }
        text = text.replace(new RegExp("\\$\\{I demand\\}", "g"), "<strong class='i_demand'>" + _("I DEMAND") + "</strong>");
        text = text.replace(new RegExp("\\$\\{I compel\\}", "g"), "<strong class='i_compel'>" + _("I COMPEL") + "</strong>");
        text = text.replace(new RegExp("\\$\\{immediately\\}", "g"), "<strong class='immediately'>" + _("immediately") + "</strong>");
        text = text.replace(new RegExp("\\$\\{icons_1_to_6\\}", "g"), this.all_icons(6, 'in_tooltip'));
        for (let age = 1; age <= 11; age++) {
            text = text.replace(new RegExp("\\$\\{age_" + age + "\\}", "g"), this.square(size, 'age', age));
        }
        for (let symbol = 0; symbol <= 13; symbol++) {
            text = text.replace(new RegExp("\\$\\{icon_" + symbol + "\\}", "g"), this.square(size, 'icon', symbol));
        }
        text = text.replace(new RegExp("\\$\\{music_note\\}", "g"), this.square(size, 'music', 'note'));
        return text;
    }

    /*
    * Tooltip management for cards
    */

    addTooltipsWithoutActionsTo(nodes: DojoNodeList) {
        let self = this;
        nodes.forEach(function (node) {
            let HTML_id = dojo.attr(node, "id");
            let id = self.getCardIdFromHTMLId(HTML_id);
            let HTML_help = self.saved_HTML_cards[id];
            self.addCustomTooltip(HTML_id, HTML_help, "");
        });
    }

    addTooltipsWithoutActionsToMyHand() {
        this.addTooltipsWithoutActionsTo(this.selectMyCardsInHand());
    }

    addTooltipsWithoutActionsToMyForecast() {
        this.addTooltipsWithoutActionsTo(this.selectMyCardsInForecast(11));
    }

    addTooltipsWithoutActionsToMyBoard() {
        this.addTooltipsWithoutActionsTo(this.selectAllCardsOnMyBoard());
    }

    addTooltipsWithoutActionsToMyArtifacts() {
        this.addTooltipsWithoutActionsTo(this.selectArtifactOnDisplay());
        this.addTooltipsWithoutActionsTo(this.selectArtifactsInMuseums());
    }

    addTooltipsWithActionsTo(nodes: DojoNodeList, action_text_function: Function, extra_param_1?: any, extra_param_2?: any, extra_param_3?: any) {
        let self = this;
        nodes.forEach(function (node: any) {
            let HTML_id = dojo.attr(node, "id");
            let id = self.getCardIdFromHTMLId(HTML_id);
            let HTML_help = self.saved_HTML_cards[id];
            let card = self.cards[id];
            let HTML_action = action_text_function(self, card, extra_param_1, extra_param_2, extra_param_3);
            self.addCustomTooltip(HTML_id, HTML_help, HTML_action);
        });
    }

    addTooltipsWithActionsToMyHand(meld_info?, city_draw_age?, city_draw_type?) {
        let cards = this.selectMyCardsInHand();
        this.addTooltipsWithActionsTo(cards, this.createActionTextForMeld, meld_info, city_draw_age, city_draw_type);
        let self = this;
        cards.forEach(function (card) {
            let HTML_id = dojo.attr(card, "id");
            let id = self.getCardIdFromHTMLId(HTML_id);
            dojo.attr(HTML_id, 'card_id', id);
        });
    }

    addTooltipsWithActionsToMyForecast(max_age_to_promote: number) {
        let cards = this.selectMyCardsInForecast(max_age_to_promote);
        this.addTooltipsWithActionsTo(cards, this.createActionTextForMeld);
        let self = this;
        cards.forEach(function (card: any) {
            let HTML_id = dojo.attr(card, "id");
            let id = self.getCardIdFromHTMLId(HTML_id);
            dojo.attr(HTML_id, 'card_id', id);
        });
    }

    addTooltipsWithActionsToBoard(cards, dogma_effect_info) {
        this.addTooltipsWithActionsTo(cards, this.createActionTextForDogma, dogma_effect_info, 'board');
        let self = this;
        cards.forEach(function (card) {
            let HTML_id = dojo.attr(card, "id");
            let id = self.getCardIdFromHTMLId(HTML_id);
            dojo.attr(HTML_id, 'card_id', id);
            dojo.attr(HTML_id, 'max_age_for_endorse_payment', dogma_effect_info[id]?.max_age_for_endorse_payment);
            dojo.attr(HTML_id, 'no_effect', dogma_effect_info[id]?.no_effect);
            dojo.attr(HTML_id, 'non_demand_effect_players', dogma_effect_info[id]?.players_executing_non_demand_effects.join(','));
            dojo.attr(HTML_id, 'echo_effect_players', dogma_effect_info[id]?.players_executing_echo_effects.join(','));
            dojo.attr(HTML_id, 'sharing_players', dogma_effect_info[id]?.sharing_players.join(','));
            dojo.attr(HTML_id, 'on_non_adjacent_board', dogma_effect_info[id]?.on_non_adjacent_board);
        });
    }

    addTooltipWithMeldActionToMyArtifacts(meld_info, city_draw_age, city_draw_type) {
        let cards = this.gamedatas.fourth_edition ? this.selectArtifactsInMuseums() : this.selectArtifactOnDisplay();
        this.addTooltipsWithActionsTo(cards, this.createActionTextForMeld, meld_info, city_draw_age, city_draw_type);
        let self = this;
        cards.forEach(function (card) {
            let HTML_id = dojo.attr(card, "id");
            let id = self.getCardIdFromHTMLId(HTML_id);
            dojo.attr(HTML_id, 'card_id', id);
        });
    }

    addTooltipWithDogmaActionToMyArtifactOnDisplay(dogma_effect_info) {
        this.addTooltipsWithActionsTo(this.selectArtifactOnDisplayIfEligibleForDogma(), this.createActionTextForDogma, dogma_effect_info, 'display');
    }

    addTooltipsWithSplayingActionsToColorsOnMyBoard(colors, colors_in_clear, splay_direction, splay_direction_in_clear) {
        let self = this;
        this.selectCardsOnMyBoardOfColors(colors).forEach(function (node) {
            let HTML_id = dojo.attr(node, "id");
            let id = self.getCardIdFromHTMLId(HTML_id);
            let HTML_help = self.saved_HTML_cards[id];
            let card = self.cards[id];

            // Search for the name of the color in clear
            let color_in_clear = '';
            for (let i = 0; i < colors.length; i++) {
                if (colors[i] = card.color) {
                    color_in_clear = colors_in_clear[i];
                    break;
                }
            }

            let HTML_action = self.createActionTextForCardInSplayablePile(card, color_in_clear, splay_direction, splay_direction_in_clear);
            self.addCustomTooltip(HTML_id, HTML_help, HTML_action);
        });
    }

    createActionTextForMeld(self: Innovation, card, meld_info?, city_draw_age?, city_draw_type?) {
        // Calculate new score (score pile + bonus icons)
        let bonus_icons: number[] = [];
        for (let i = 0; i < 5; i++) {
            let pile_zone = self.zone["board"][self.player_id][i];
            let splay_direction = pile_zone.splay_direction;
            // If there are no cards in the stack yet, treat the pile as unsplayed
            if (pile_zone.items.length == 0) {
                splay_direction = 0;
            }
            if (i == card.color) {
                bonus_icons = bonus_icons.concat(self.getVisibleBonusIconsInPile(pile_zone.items, splay_direction, card));
            } else {
                bonus_icons = bonus_icons.concat(self.getVisibleBonusIconsInPile(pile_zone.items, splay_direction));
            }
        }
        let new_score = self.computeTotalScore(self.zone.score[self.player_id].items, bonus_icons);

        let HTML_action = "<p class='possible_action'>" + _("Click to meld this card.") + "<p>";
        // See if melding this card would cover another one
        let pile = self.zone["board"][self.player_id][card.color].items;
        let top_card: Card | null = null;
        if (pile.length > 0) {
            let top_card_id = self.getCardIdFromHTMLId(pile[pile.length - 1].id);
            top_card = self.cards[top_card_id];
            if (self.gamedatas.cities_expansion_enabled || self.gamedatas.echoes_expansion_enabled) {
                HTML_action += dojo.string.substitute("<p>" + _("If you do, it will cover ${age} ${card_name}, you will have a total score of ${score}, and your new featured icon counts will be:") + "<p>",
                    {
                        'age': self.square('N', 'age', top_card!.age, 'type_' + top_card!.type),
                        'card_name': "<span class='card_name'>" + _(top_card!.name) + "</span>",
                        'score': new_score
                    });
            } else {
                HTML_action += dojo.string.substitute("<p>" + _("If you do, it will cover ${age} ${card_name} and your new ressource counts will be:") + "<p>",
                    {
                        'age': self.square('N', 'age', top_card!.age, 'type_' + top_card!.type),
                        'card_name': "<span class='card_name'>" + _(top_card!.name) + "</span>"
                    });
            }
        } else {
            if (self.gamedatas.cities_expansion_enabled || self.gamedatas.echoes_expansion_enabled) {
                HTML_action += "<p>" + dojo.string.substitute(_("If you do, you will have a total score of ${score} and your new featured icon counts will be:"), { 'score': new_score }) + "</p>";
            } else {
                HTML_action += "<p>" + _("If you do, your new ressource counts will be:") + "</p>";
            }
        }

        // Calculate new ressource count if this card is melded
        let current_icon_counts = new Map<number, number>();
        let new_icon_counts = new Map<number, number>();
        for (let icon = 1; icon <= 7; icon++) {
            let icon_count = self.counter["resource_count"][self.player_id][icon].getValue();
            current_icon_counts.set(icon, icon_count);
            new_icon_counts.set(icon, icon_count);
        }
        self.incrementMap(new_icon_counts, getAllIcons(card));
        if (top_card != null) {
            let splay_indicator = 'splay_indicator_' + self.player_id + '_' + top_card.color;
            let splay_direction = 0;
            for (let direction = 0; direction <= 4; direction++) {
                if (dojo.hasClass(splay_indicator, 'splay_' + direction)) {
                    splay_direction = direction;
                    break;
                }
            }
            self.decrementMap(new_icon_counts, getHiddenIconsWhenSplayed(top_card, splay_direction));
        }

        HTML_action += self.createSimulatedRessourceTable(current_icon_counts, new_icon_counts);

        let splay_icon_triggers_city_draw = false;
        let splay_icon_direction = 11 <= card.spot_3 && card.spot_3 <= 13 ? card.spot_3 - 10 : 11 <= card.spot_6 && card.spot_6 <= 13 ? card.spot_6 - 10 : null;
        if (city_draw_age != null && city_draw_type != null && splay_icon_direction != null) { // city_draw_age and city_draw_type will be null if this is a promotion or an initial meld (neither counts as a Meld action)
            let pile_zone = self.zone["board"][self.player_id][card.color];
            if (pile_zone.items.length >= 1 && splay_icon_direction != pile_zone.splay_direction) {
                splay_icon_triggers_city_draw = true;
            }
        }

        if (splay_icon_triggers_city_draw) {
            HTML_action += dojo.string.substitute("<p>" + _("You will also draw a ${age} since the arrow icon on this card will splay the pile in a new direction.") + "</p>",
                { 'age': self.square('N', 'age', city_draw_age, 'type_' + city_draw_type), }
            );
        } else if (meld_info !== undefined && meld_info[card.id] !== undefined && meld_info[card.id].triggers_city_draw) {
            HTML_action += dojo.string.substitute("<p>" + _("You will also draw a ${age} since this Meld action will add a new color to your board.") + "</p>",
                { 'age': self.square('N', 'age', city_draw_age, 'type_' + city_draw_type), }
            );
        }

        return HTML_action;
    }

    createActionTextForDogma(self: Innovation, card: Card, dogma_effect_info: any, card_location: string): string {
        let info = dogma_effect_info[card.id];

        // Some cards (i.e. Battleship Yamato and City cards) are not able to be executed
        if (!info) {
            return "";
        }

        let on_display = card_location == 'display';
        let exists_i_demand_effect = card.i_demand_effect !== null;
        let exists_i_compel_effect = card.i_compel_effect !== null;
        let exists_non_demand_effect = card.non_demand_effect_1 !== null;
        let can_endorse = dogma_effect_info[card.id].max_age_for_endorse_payment;
        let on_non_adjacent_board = dogma_effect_info[card.id].on_non_adjacent_board;

        if (info.no_effect) {
            return "<p class='warning'>" + _('Activating this card will have no effect.') + "</p>";
        }

        let HTML_action = "<p class='possible_action'>";
        let HTML_endorse_action = "<p class='possible_action'>";
        if (on_display) {
            if (self.gamedatas.fourth_edition) {
                HTML_action += _("Click 'Dogma' to execute the dogma effect(s) of this card.");
            } else {
                HTML_action += _("Click 'Dogma and Return' to execute the dogma effect(s) of this card.");
            }
        } else if (can_endorse) {
            if (self.gamedatas.fourth_edition) {
                HTML_action += dojo.string.substitute(
                    _("Click and you will be given the option to either use a Dogma action targeting this card, or to use an Endorse action by junking a card of value ${age} or lower from your hand."),
                    { 'age': self.square('N', 'age', dogma_effect_info[card.id].max_age_for_endorse_payment) }
                );
            } else {
                HTML_action += dojo.string.substitute(
                    _("Click and you will be given the option to either use a Dogma action targeting this card, or to use an Endorse action by tucking a card of value ${age} or lower from your hand."),
                    { 'age': self.square('N', 'age', dogma_effect_info[card.id].max_age_for_endorse_payment) }
                );
            }
        } else if (on_non_adjacent_board) {
            HTML_action += _("Click and you will be given the option to choose a card to return from your hand in order to execute the dogma effect(s) of this card.");
        } else {
            HTML_action += _("Click to execute the dogma effect(s) of this card.");
        }

        HTML_action += "</p>";
        if (can_endorse) {
            HTML_action += "<p>" + _("If you use a Dogma action:") + "</p>";
            HTML_endorse_action += "<p>" + _("If you use an Endorse action:") + "</p>";
        } else {
            HTML_action += "<p>" + _("If you do:") + "</p>";
        }
        HTML_action += "<ul class='recap_dogma'>";
        HTML_endorse_action += "<ul class='recap_dogma'>";

        if (info.num_echo_effects > 0) {
            if (info.players_executing_echo_effects.length == 1) {
                HTML_action += "<li>" + _("You will execute the echo effect(s) alone.") + "</li>";
                HTML_endorse_action += "<li>" + _("You will execute the echo effect(s) alone twice.") + "</li>";
            } else if (info.players_executing_echo_effects.length > 1) {
                let other_players = self.getOtherPlayersCommaSeparated(info.players_executing_echo_effects);
                HTML_action += "<li>" + dojo.string.substitute(_("${players} will share each echo effect before you execute it."), { 'players': other_players }) + "</li>";
                HTML_endorse_action += "<li>" + dojo.string.substitute(_("${players} will share each echo effect before you execute it twice."), { 'players': other_players }) + "</li>";
            }
        }

        if (exists_i_demand_effect) {
            if (info.players_executing_i_demand_effects.length == 0) {
                HTML_action += "<li>" + _("Nobody will execute the I demand effect.") + "</li>"
                HTML_endorse_action += "<li>" + _("Nobody will execute the I demand effect.") + "</li>"
            } else {
                let other_players = self.getOtherPlayersCommaSeparated(info.players_executing_i_demand_effects);
                HTML_action += "<li>" + dojo.string.substitute(_("${players} will execute the I demand effect."), { 'players': other_players }) + "</li>"
                HTML_endorse_action += "<li>" + dojo.string.substitute(_("${players} will execute the I demand effect twice."), { 'players': other_players }) + "</li>"
            }
        }

        if (exists_i_compel_effect) {
            if (info.players_executing_i_compel_effects.length == 0) {
                HTML_action += "<li>" + _("Nobody will execute the I compel effect.") + "</li>"
                HTML_endorse_action += "<li>" + _("Nobody will execute the I compel effect.") + "</li>"
            } else {
                let other_players = self.getOtherPlayersCommaSeparated(info.players_executing_i_compel_effects)
                HTML_action += "<li>" + dojo.string.substitute(_("${players} will execute the I compel effect."), { 'players': other_players }) + "</li>";
                HTML_endorse_action += "<li>" + dojo.string.substitute(_("${players} will execute the I compel effect twice."), { 'players': other_players }) + "</li>";
            }
        }

        if (exists_non_demand_effect) {
            if (info.players_executing_non_demand_effects.length == 1) {
                HTML_action += "<li>" + _("You will execute the non-demand effect(s) alone.") + "</li>"
                HTML_endorse_action += "<li>" + _("You will execute the non-demand effect(s) alone twice.") + "</li>"
            } else if (info.players_executing_non_demand_effects.length > 1) {
                let other_players = self.getOtherPlayersCommaSeparated(info.players_executing_non_demand_effects);
                HTML_action += "<li>" + dojo.string.substitute(_("${players} will share each non-demand effect before you execute it."), { 'players': other_players }) + "</li>";
                HTML_endorse_action += "<li>" + dojo.string.substitute(_("${players} will share each non-demand effect before you execute it twice."), { 'players': other_players }) + "</li>";
            }
        }

        if (on_display) {
            HTML_action += "<li>" + _("You will return this Artifact afterwards.") + "</li>";
        }

        HTML_action += "</ul>";
        if (can_endorse) {
            HTML_action += HTML_endorse_action + "</ul>";
        }

        return HTML_action;
    }

    getOtherPlayersCommaSeparated(player_ids) {
        let players: string[] = [];
        for (let i = 0; i < player_ids.length; i++) {
            if (player_ids[i] != this.player_id) {
                let player = $('name_' + player_ids[i]).outerHTML.replace("<p", "<span class='name_in_tooltip'").replace("</p", "</span");
                players.push(player);
            }
        }
        return players.join(', ');
    }

    createActionTextForCardInSplayablePile(card: Card, color_in_clear, splay_direction, splay_direction_in_clear) {
        let pile = this.zone["board"][this.player_id][card.color].items;

        let splay_indicator = 'splay_indicator_' + this.player_id + '_' + card.color;
        let current_splay_direction: number = 0;
        for (let direction = 0; direction <= 4; direction++) {
            if (dojo.hasClass(splay_indicator, 'splay_' + direction)) {
                current_splay_direction = direction;
                break;
            }
        }

        // Calculate new resource count if the splay direction changes
        let current_icon_counts = new Map<number, number>();
        let new_icon_counts = new Map<number, number>();
        for (let icon = 1; icon <= 7; icon++) {
            let icon_count = this.counter["resource_count"][this.player_id][icon].getValue();
            current_icon_counts.set(icon, icon_count);
            new_icon_counts.set(icon, icon_count);
        }
        for (let i = 0; i < pile.length - 1; i++) { // all cards except top one
            let pile_card = this.cards[this.getCardIdFromHTMLId(pile[i].id)]
            this.decrementMap(new_icon_counts, getHiddenIconsWhenSplayed(pile_card, current_splay_direction));
            this.incrementMap(new_icon_counts, getHiddenIconsWhenSplayed(pile_card, splay_direction));
        }

        // Calculate new score (score pile + bonus icons)
        let bonus_icons: number[] = [];
        for (let i = 0; i < 5; i++) {
            let pile_zone = this.zone["board"][this.player_id][i];
            if (i == card.color) {
                bonus_icons = bonus_icons.concat(this.getVisibleBonusIconsInPile(pile_zone.items, splay_direction));
            } else {
                bonus_icons = bonus_icons.concat(this.getVisibleBonusIconsInPile(pile_zone.items, pile_zone.splay_direction));
            }
        }
        let new_score = this.computeTotalScore(this.zone["score"][this.player_id].items, bonus_icons);

        let HTML_action = "<p class='possible_action'>" + dojo.string.substitute(_("Click to splay your ${color} stack ${direction}."), { 'color': _(color_in_clear), 'direction': _(splay_direction_in_clear) }) + "<p>";
        if (this.gamedatas.cities_expansion_enabled || this.gamedatas.echoes_expansion_enabled) {
            HTML_action += "<p>" + dojo.string.substitute(_("If you do, you will have a total score of ${score} and your new featured icon counts will be:"), { 'score': new_score }) + "</p>";
        } else {
            HTML_action += "<p>" + _("If you do, your new ressource counts will be:") + "</p>";
        }
        HTML_action += this.createSimulatedRessourceTable(current_icon_counts, new_icon_counts);

        return HTML_action;
    }

    /** Returns all visible bonus icons in a particular pile, optionally pretending a card is placed on top of the pile */
    getVisibleBonusIconsInPile(pile, splay_direction: number, card_being_melded = null) {
        let bonus_icons: number[] = [];

        // Top card
        let top_card: Card | null = null;
        if (pile.length > 0) {
            top_card = this.cards[this.getCardIdFromHTMLId(pile[pile.length - 1].id)];
        }
        if (card_being_melded != null) {
            top_card = card_being_melded;
        }
        if (top_card != null) {
            console.log(getAllIcons(top_card));
            bonus_icons.concat(getBonusIconValues(getAllIcons(top_card)));
        }

        // Cards underneath
        let pile_length = card_being_melded == null ? pile.length : pile.length + 1;
        for (let i = 0; i < pile_length - 1; i++) {
            let pile_card = this.cards[this.getCardIdFromHTMLId(pile[i].id)];
            bonus_icons.concat(getBonusIconValues(this.getVisibleBonusIconsInPile(pile_card, splay_direction)));
        }

        console.log(bonus_icons);

        return bonus_icons.filter(val => val > 0); // Remove the zeroes
    }

    /** Computes what the player's total score would be given a score pile and list of bonus icons.  */
    computeTotalScore(score_pile, bonus_icons: number[]) {
        let score = 0;
        for (let i = 0; i < score_pile.length; i++) {
            score += this.getCardAgeFromHTMLId(score_pile[i].id);
        }
        if (bonus_icons.length > 0) {
            let max_bonus = 0;
            for (let i = 0; i < bonus_icons.length; i++) {
                if (bonus_icons[i] > max_bonus) {
                    max_bonus = bonus_icons[i];
                }
            }
            score += max_bonus + bonus_icons.length - 1;
        }
        return score;
    }

    /** Counts how many of a particular icon is visible in a specific pile */
    countVisibleIconsInPile(pile, splay_direction: number, icon: number) {
        let count = 0;

        // Top card
        if (pile.length > 0) {
            let card = this.cards[this.getCardIdFromHTMLId(pile[pile.length - 1].id)];
            count += countMatchingIcons(getAllIcons(card), icon);
        }

        // Cards underneath
        for (let i = 0; i < pile.length - 1; i++) {
            let card = this.cards[this.getCardIdFromHTMLId(pile[i].id)];
            count += countMatchingIcons(getVisibleIconsWhenSplayed(card, splay_direction), icon);
        }

        return count;
    }

    createSimulatedRessourceTable(current_icon_counts: Map<number, number>, new_icon_counts: Map<number, number>) {
        let table = dojo.create('table', { 'class': 'ressource_table' });
        let symbol_line = dojo.create('tr', null, table);
        let count_line = dojo.create('tr', null, table);
        let max_icon = this.gamedatas.fourth_edition ? 7 : 6;
        for (let icon = 1; icon <= max_icon; icon++) {
            let current_count = current_icon_counts.get(icon) ?? 0;
            let new_count = new_icon_counts.get(icon) ?? 0;
            let comparator = new_count == current_count ? 'equal' : (new_count > current_count ? 'more' : 'less');
            dojo.place('<td><div class="ressource with_white_border ressource_' + icon + ' square P icon_' + icon + '"></div></td>', symbol_line);
            dojo.place('<td><div class="ressource with_white_border' + icon + ' ' + comparator + '">&nbsp;&#8239;' + new_count + '</div></td>', count_line);
        }
        return table.outerHTML;
    }

    /*
    * Selectors for connect event, usable to use with this.on, this.off functions and .addClass and .removeClass methods
    */
    selectAllCards() {
        return dojo.query(".card, .recto");
    }

    selectMyCardsInHand() {
        return dojo.query("#hand_" + this.player_id + " > .card");
    }

    selectMyCardsInForecast(max_age_to_promote: number) {
        let queries: string[] = [];
        for (let age = 1; age <= max_age_to_promote; age++) {
            queries.push("#my_forecast_verso > .age_" + age);
        }
        return dojo.query(queries.join(","));
    }

    selectMyCardBacksInForecast(max_age_to_promote: number = 11) {
        let queries: string[] = [];
        for (let age = 1; age <= max_age_to_promote; age++) {
            queries.push(`#forecast_${this.player_id} > .age_${age}`);
        }
        return dojo.query(queries.join(","));
    }

    selectArtifactOnDisplay() {
        return dojo.query("#display_" + this.player_id + " > .card");
    }

    selectArtifactOnDisplayIfEligibleForDogma() {
        let cards = dojo.query("#display_" + this.player_id + " > .card");
        // Battleship Yamato does not have any icons on it so it cannot be executed
        if (cards.length > 0 && this.getCardIdFromHTMLId(cards[0].id) == 188) {
            cards.pop();
        }
        return cards;
    }

    selectArtifactsInMuseums() {
        return dojo.query("#museums_" + this.player_id + " > .card:nth-child(2n)");
    }

    selectAllCardsOnMyBoard() {
        return dojo.query("#board_" + this.player_id + " .card");
    }

    selectCardsOnMyBoardOfColors(colors) {
        let queries: string[] = []
        for (let i = 0; i < colors.length; i++) {
            let color = colors[i];
            queries.push("#board_" + this.player_id + "_" + color + " .card")
        }
        return dojo.query(queries.join(","));
    }

    selectTopCardsEligibleForDogma(player_ids): DojoNodeList {
        let list: DojoNodeList = new dojo.NodeList();
        for (let i = 0; i < player_ids.length; i++) {
            let player_board = this.zone["board"][player_ids[i]];
            for (let color = 0; color < 5; color++) {
                let pile = player_board[color].items;
                if (pile.length == 0) {
                    continue;
                }
                let top_card = pile[pile.length - 1];
                let card_id = this.getCardIdFromHTMLId(top_card.id);
                // Only cards with a featured icon can be dogma'd
                if (!Number.isNaN(this.cards[card_id].dogma_icon)) {
                    list.push(dojo.byId(top_card.id));
                }
            }
        }
        return list;
    }

    selectMyTopCardsEligibleForEndorsedDogma(dogma_effect_info) {
        let player_board = this.zone["board"][this.player_id];
        let list: DojoNodeList = new dojo.NodeList();
        for (let color = 0; color < 5; color++) {
            let pile = player_board[color].items;
            if (pile.length == 0) {
                continue;
            }
            let top_card = pile[pile.length - 1];
            let card_id = this.getCardIdFromHTMLId(top_card.id);
            // Only cards with a featured icon can be dogma'd
            if (Number(this.cards[card_id].dogma_icon) != 0 && dogma_effect_info[card_id]?.max_age_for_endorse_payment) {
                list.push(dojo.byId(top_card.id));
            }
        }
        return list;
    }

    selectMyCardsEligibleForEndorsedDogmaPayment(max_age_for_endorse_payment: number) {
        let queries: string[] = [];
        for (let age = 1; age <= max_age_for_endorse_payment; age++) {
            queries.push(`#hand_${this.player_id} > .age_${age}`);
        }
        return dojo.query(queries.join(","));
    }

    selectClaimableStandardAchievements(claimable_ages) {
        let queries: string[] = [];
        for (let i = 0; i < claimable_ages.length; i++) {
            let age = claimable_ages[i];
            queries.push("#achievements > .age_" + age);
        }
        return dojo.query(queries.join(","));
    }

    selectClaimableSecrets(claimable_ages) {
        let queries: string[] = [];
        for (let i = 0; i < claimable_ages.length; i++) {
            let age = claimable_ages[i];
            queries.push(`#safe_${this.player_id} > .age_${age}`);
        }
        return dojo.query(queries.join(","));
    }

    selectDrawableCard(age_to_draw: any, type_to_draw: any) {
        let deck_to_draw_in = this.zone["deck"][type_to_draw][age_to_draw].items;
        let top_card = deck_to_draw_in[deck_to_draw_in.length - 1];
        return dojo.query("#" + top_card.id);
    }

    selectCardsFromList(cards) {
        if (cards.length == 0) {
            return null;
        }
        let identifiers: string[] = [];
        for (let i = 0; i < cards.length; i++) {
            let card = cards[i];
            if (card.age === null) {
                identifiers.push("#" + this.getCardHTMLId(card.id, card.age, card.type, card.is_relic, "S card"));
            } else {
                identifiers.push("#" + this.getCardHTMLId(card.id, card.age, card.type, card.is_relic, "M card"));
            }
        }
        return dojo.query(identifiers.join(","));
    }

    selectRectosFromList(recto_positional_infos_array) {
        if (recto_positional_infos_array.length == 0) {
            return null;
        }
        let identifiers: string[] = [];
        for (let i = 0; i < recto_positional_infos_array.length; i++) {
            let card = recto_positional_infos_array[i];
            let zone = this.getZone(card['location'], card.owner, card.type, card.age);
            let id = this.getCardIdFromPosition(zone, card.position, card.age, card.type, card.is_relic)
            identifiers.push("#" + this.getCardHTMLId(id, card.age, card.type, card.is_relic, zone.HTML_class));
        }
        return dojo.query(identifiers.join(","));
    }

    /*
    * Deactivate all click events
    */
    deactivateClickEvents() {
        this.deactivated_cards = dojo.query(".clickable");
        this.deactivated_cards.removeClass("clickable");

        this.deactivated_cards_mid_dogma = dojo.query(".mid_dogma");
        this.deactivated_cards_mid_dogma.removeClass("mid_dogma");

        this.deactivated_cards_can_endorse = dojo.query(".can_endorse");
        this.deactivated_cards_can_endorse.removeClass("can_endorse");

        this.off(this.deactivated_cards, 'onclick');

        this.erased_pagemaintitle_text = $('pagemaintitletext').innerHTML;

        dojo.query('#generalactions > .action-button, .extra_text').addClass('hidden'); // Hide buttons
        $('pagemaintitletext').innerHTML = _("Move recorded. Waiting for update...");

    }

    resurrectClickEvents(revert_text: boolean) {
        this.deactivated_cards.addClass("clickable");
        this.deactivated_cards_mid_dogma.addClass("mid_dogma");
        this.deactivated_cards_can_endorse.addClass("can_endorse");

        this.restart(this.deactivated_cards, 'onclick');

        dojo.query('#generalactions > .action-button, .extra_text').removeClass('hidden'); // Show buttons again
        if (revert_text) {
            $('pagemaintitletext').innerHTML = this.erased_pagemaintitle_text;
        }
    }

    getCardSizeInZone(zone_HTML_class: string) {
        return zone_HTML_class.split(' ')[0];
    }

    getCardTypeInZone(zone_HTML_class: string) {
        return zone_HTML_class.split(' ')[1];
    }

    getZone(location: string, owner: number, type?: number, age?: number, color?: number) {
        let root = this.zone[location];
        switch (location) {
            case "deck":
                return root[type!][age!];
            case "relics":
            case "junk":
                return root[0];
            case "museums":
                if (owner == 0) {
                    return age === null ? this.zone["available_museums"][0] : this.zone[location][0];
                } else {
                    return root[owner];
                }
            case "achievements":
                if (owner == 0) {
                    return age === null ? this.zone["special_achievements"][0] : this.zone["achievements"][0];
                } else {
                    return root[owner];
                }
            case "hand":
            case "display":
            case "forecast":
            case "score":
            case "revealed":
            case "safe":
                return root[owner];
            case "board":
                return root[owner][color!];
        }
    }

    getCardIdFromPosition(zone, position, age, type, is_relic) {
        // For relics we use the real IDs (since there is only one of each age)
        if (parseInt(is_relic) == 1) {
            return 212 + parseInt(age);
        }

        if (!zone.grouped_by_age_type_and_is_relic) {
            return this.getCardIdFromHTMLId(zone.items[position].id);
        }

        // A relative position makes it easy to decide if this new card should go before or after another card.
        // The cards are sorted by age, breaking ties by their type, and then breaking ties with non-relics first.
        let relative_position = ((age === null ? Infinity : parseInt(age) * 6) + parseInt(type)) * 2 + parseInt(is_relic);

        let p = 0;
        for (let i = 0; i < zone.items.length; i++) {
            let item = zone.items[i];
            let item_age = this.getCardAgeFromHTMLId(item.id);
            let item_type = this.getCardTypeFromHTMLId(item.id);
            let item_is_relic = this.getCardIsRelicFromHTMLId(item.id);
            let item_relative_position = ((isNaN(item_age) ? Infinity : item_age * 6) + item_type) * 2 + item_is_relic;

            if (item_relative_position < relative_position) {
                continue;
            }
            if (p == position) {
                return this.getCardIdFromHTMLId(item.id);
            }
            p++;
        }

        return undefined;
    }

    getCardPositionFromId(zone, id, age, type, is_relic) {
        if (!zone.grouped_by_age_type_and_is_relic) {
            for (let p = 0; p < zone.items.length; p++) {
                let item = zone.items[p];
                if (this.getCardIdFromHTMLId(item.id) == id) {
                    return p;
                }
            }
        }
        let p = 0;
        for (let i = 0; i < zone.items.length; i++) {
            let item = zone.items[i];
            if (this.getCardAgeFromHTMLId(item.id) != age) {
                continue;
            }
            if (this.getCardTypeFromHTMLId(item.id) != type) {
                continue;
            }
            if (this.getCardIsRelicFromHTMLId(item.id) != parseInt(is_relic)) {
                continue;
            }
            if (this.getCardIdFromHTMLId(item.id) == id) {
                return p;
            }
            p++;
        }

        return undefined;
    }

    getCardHTMLIdFromEvent(event: any) {
        return dojo.getAttr(event.currentTarget, 'id');
    }

    getCardHTMLId(id, age, type, is_relic, zone_HTML_class: string): string {
        return ["item_" + id, "age_" + age, "type_" + type, "is_relic_" + parseInt(is_relic), zone_HTML_class.replace(" ", "__")].join("__");
    }

    getCardHTMLClass(id, age, type, is_relic, card, zone_HTML_class: string) {
        let simplified_card_layout = this.bga.userPreferences.get(111) == 1;
        let classes = ["item_" + id, "age_" + age, "type_" + type, zone_HTML_class];
        if (parseInt(is_relic)) {
            classes.push("relic");
        }
        if (card !== null) {
            classes.push("color_" + card.color);
        }
        if (simplified_card_layout) {
            classes.push("simplified");
        }
        // TODO(4E): Finish updating City graphics
        if (this.gamedatas.fourth_edition && type != 2) {
            classes.push("fourth");
        } else {
            classes.push("third");
        }
        return classes.join(" ");
    }

    getCardIdFromHTMLId(HTML_id: string) {
        return parseInt(HTML_id.split("__")[0].substr(5));
    }

    getCardAgeFromHTMLId(HTML_id: string) {
        return parseInt(HTML_id.split("__")[1].substr(4));
    }

    getCardTypeFromHTMLId(HTML_id: string) {
        return parseInt(HTML_id.split("__")[2].substr(5));
    }

    getCardIsRelicFromHTMLId(HTML_id: string) {
        return parseInt(HTML_id.split("__")[3].substr(9));
    }

    /*
    * Card creation
    */
    createCard(id, age, type, is_relic, zone_HTML_class: string, card) {
        let HTML_id = this.getCardHTMLId(id, age, type, is_relic, zone_HTML_class);
        let HTML_class = this.getCardHTMLClass(id, age, type, is_relic, card, zone_HTML_class);
        let size = this.getCardSizeInZone(zone_HTML_class);

        const illustratedAge11Back = this.gamedatas.fourth_edition && Number(age) === 11 &&
            Number(type) >= 0 && Number(type) <= 5 && !Number(is_relic) && card === null && zone_HTML_class === 'S recto';
        const simplified_card_back = this.bga.userPreferences.get(110) == 2 ||
            (!illustratedAge11Back && (age == 11 || type == 5));

        let HTML_inside = '';
        if (card === null) {
            if (age === null || !simplified_card_back) {
                HTML_inside = ''
            } else {
                HTML_inside = "<span class='card_back_text " + HTML_class + "'>" + age + "</span>";
            }
        } else {
            if (isFountain(card.id)) {
                HTML_inside = `<span class="square in_tooltip icon_9 fountain_flag_card color_${card.color}"></span>`;
            } else if (isFlag(card.id)) {
                HTML_inside = `<span class="square in_tooltip icon_8 fountain_flag_card color_${card.color}"></span>`;
            } else if (isMuseum(card.id)) {
                HTML_inside = '';
            } else {
                HTML_inside = this.writeOverCard(card, size, HTML_id);
            }
        }

        let card_type = "";
        if (size == 'L') {
            switch (parseInt(type)) {
                case 0:
                    card_type = "<div class='card_type'>" + _("This card is from the base game.") + "</div>";
                    break;
                case 1:
                    card_type = "<div class='card_type'>" + _("This card is from the Artifacts of History expansion.") + "</div>";
                    break;
                case 2:
                    card_type = "<div class='card_type'>" + _("This card is from the Cities of Destiny expansion.") + "</div>";
                    break;
                case 3:
                    card_type = "<div class='card_type'>" + _("This card is from the Echoes of the Past expansion.") + "</div>";
                    break;
                case 4:
                    card_type = "<div class='card_type'>" + _("This card is from the Figures in the Sand expansion.") + "</div>";
                    break;
                case 5:
                    card_type = "<div class='card_type'>" + _("This card is from the Unseen expansion.") + "</div>";
            }
        }

        const graphics_class = age === null ? "" : simplified_card_back ? "simplified_card_back" :
            illustratedAge11Back ? "default_card_back ultimate_age_11_back" : "default_card_back";
        return "<div id='" + HTML_id + "' class='" + graphics_class + " " + HTML_class + "'>" + HTML_inside + "</div>" + card_type;
    }

    createCardForCardBrowser(id: number) {
        const card = this.cards[id];
        const size = 'L';
        const HTML_class = this.getCardHTMLClass(id, card.age, card.type, card.is_relic, card, `${size} card`);
        const HTML_id = `browse_card_id_${id}`;
        const HTML_inside = this.writeOverCard(card, size, HTML_id);
        const simplified_card_back = this.bga.userPreferences.get(110) == 2;
        const graphics_class = simplified_card_back ? "simplified_card_back" : "default_card_back";
        return `<div id='${HTML_id}' class='${graphics_class} ${HTML_class}'>${HTML_inside}</div>`;
    }

    writeOverCard(card, size: string, HTML_id: string): string {
        const card_data: Card = this.cards[card.id];

        var edition = this.gamedatas.fourth_edition ? 'fourth' : 'third';

        const icon1 = this.getIconDiv(card_data, card_data.spot_1, `top left ${edition}`, size);
        const icon2 = this.getIconDiv(card_data, card_data.spot_2, `bottom left ${edition}`, size);
        const icon3 = this.getIconDiv(card_data, card_data.spot_3, `bottom center ${edition}`, size);
        const icon4 = this.getIconDiv(card_data, card_data.spot_4, `bottom right ${edition}`, size);
        const icon5 = this.getIconDiv(card_data, card_data.spot_5, `top right ${edition}`, size);
        const icon6 = this.getIconDiv(card_data, card_data.spot_6, `top center ${edition}`, size);

        // TODO(4E): Remove this once the City graphics are in
        edition = this.gamedatas.fourth_edition && card.type != 2 ? 'fourth' : 'third';

        const card_age = this.createAdjustedContent(card.faceup_age, `card_age type_${card_data.type} color_${card_data.color} ${edition}`, size, size == 'M' ? (this.gamedatas.fourth_edition ? 11 : card.age >= 10 ? 7 : 9) : 30);

        const title = _(card_data.name).toUpperCase();
        const card_title = this.createAdjustedContent(title, `card_title type_${card_data.type} color_${card_data.color} ${edition}`, size, size == 'M' ? 11 : 30, `card_title_${card.id}`);

        const i_demand_effect = card_data.i_demand_effect ? this.createDogmaEffectText(_(card_data.i_demand_effect), card.dogma_icon, size, card.color, 'dark', 'i_demand_effect color_' + card.color) : "";
        const i_compel_effect = card_data.i_compel_effect ? this.createDogmaEffectText(_(card_data.i_compel_effect), card.dogma_icon, size, card.color, 'dark', 'i_compel_effect color_' + card.color) : "";
        const non_demand_effect_1 = card_data.non_demand_effect_1 ? this.createDogmaEffectText(_(card_data.non_demand_effect_1), card.dogma_icon, size, card.color, 'light', 'non_demand_effect_1 color_' + card.color) : "";
        const non_demand_effect_2 = card_data.non_demand_effect_2 ? this.createDogmaEffectText(_(card_data.non_demand_effect_2), card.dogma_icon, size, card.color, 'light', 'non_demand_effect_2 color_' + card.color) : "";
        const non_demand_effect_3 = card_data.non_demand_effect_3 ? this.createDogmaEffectText(_(card_data.non_demand_effect_3), card.dogma_icon, size, card.color, 'light', 'non_demand_effect_3 color_' + card.color) : "";

        const dogma_effects = this.createAdjustedContent(i_demand_effect + i_compel_effect + non_demand_effect_1 + non_demand_effect_2 + non_demand_effect_3, `card_effects ${edition}`, size, size == 'M' ? 10 : 17);

        return icon1 + icon2 + icon3 + icon4 + icon5 + icon6 + card_age + card_title + dogma_effects;
    }

    getIconDiv(card: Card, icon: number | null, extra_classes: string, size: string) {
        if (icon === null || Number.isNaN(icon)) {
            return '';
        }
        if (icon == 0) {
            return `<div class="hexagon_card_icon ${size} ${extra_classes} hexagon_icon_${card.id}"></div>`;
        }
        if (icon <= 7) {
            let div = `<div class="square_card_icon ${size} color_${card.color} ${extra_classes} icon_${icon}"></div>`;
            if (icon != null && extra_classes.includes('top center') && (!this.gamedatas.fourth_edition || card.age <= 5)) {
                div += `<div class="city_search_icon ${size} color_${card.color}"></div>`;
            }
            return div;
        }
        if (icon == 10) {
            let div = this.createAdjustedContent(this.parseForRichedText(_(card.echo_effect), size), 'echo_effect light color_' + card.color + ' square_card_icon ' + size + ' ' + extra_classes + ' icon_' + icon, size, size == 'M' ? 11 : 20);
            // Add "display: table;" styling after the size is computed, otherwise it messes up the calculation.
            return div.replace("div class", 'div style="display: table;" class');
        }
        if (icon >= 101) {
            return `<div class="bonus_card_icon ${size} ${extra_classes} bonus_color color_${card.color}"></div><div class="bonus_card_icon ${size} ${extra_classes} bonus_value bonus_${icon - 100}"></div>`;
        }
        return `<div class="city_special_icon ${size} color_${card.color} ${extra_classes} icon_${icon}"></div>`;
    }

    getSpecialAchievementText(card) {
        if (isFountain(card.id)) {
            return _("This represents a visible fountain on your board which currently counts as an achievement.");
        } else if (isFlag(card.id)) {
            return _("This represents a visible flag on your board which currently counts as an achievement since no other player has more visible cards of this color.");
        } else if (isMuseum(card.id)) {
            if (card.location === 'achievements') {
                return _("This museum was earned as an achievement.");
            } else {
                return _("This museum is available.");
            }
        }
        const card_data = this.cards[card.id];
        const name = _(card_data.name).toUpperCase();
        const is_monument = card.id == 106 && !this.gamedatas.fourth_edition;
        const note_for_monument = _("Note: Transfered cards from other players do not count toward this achievement, nor does exchanging cards from your hand and score pile.");
        const div_condition_for_claiming = "<div><b>" + name + "</b>: " + this.parseForRichedText(_(card_data.condition_for_claiming), 'in_tooltip') + "</div>" + (is_monument ? "<div></br>" + note_for_monument + "</div>" : "");

        let div_alternative_condition_for_claiming = "";
        if (card_data.alternative_condition_for_claiming != null) {
            div_alternative_condition_for_claiming = "</br><div>" + this.parseForRichedText(_(card_data.alternative_condition_for_claiming), 'in_tooltip') + "</div>";
        }

        return div_condition_for_claiming + div_alternative_condition_for_claiming;
    }

    /*
    * Zone management systemcard
    */
    createZone(location: string, owner: string | number, type: number | null = null, age: number | null = null, color: number | null = null, grouped_by_age_type_and_is_relic: boolean | null = null, counter_method: string | null = null, counter_display_zero: boolean | null = null) {
        let owner_string = owner != 0 ? '_' + owner : '';
        let type_string = type !== null ? '_' + type : '';
        let age_string = age !== null ? '_' + age : '';
        let color_string = color !== null ? '_' + color : '';

        // Dimension of a card in the zone
        let new_location: string;
        if (location == "hand") {
            if (owner == this.player_id) {
                new_location = 'my_hand';
            } else {
                new_location = 'opponent_hand';
            }
        } else {
            new_location = location;
        }

        let HTML_class = this.HTML_class.get(new_location)!;
        let card_dimensions = this.card_dimensions[HTML_class];

        // Width of the zone
        let zone_width;
        if (['board', 'score', 'forecast', 'safe'].includes(new_location)) {
            zone_width = card_dimensions.width; // Will change dynamically
        } else if (new_location != 'relics' && new_location != 'achievements' && new_location != 'special_achievements') {
            let delta_x = this.delta[new_location].x
            let n = this.num_cards_in_row.get(new_location)!;
            zone_width = card_dimensions.width + (n - 1) * delta_x;
        }

        // Id of the container
        let div_id = "";
        if (location == "my_score_verso" || location == "my_forecast_verso" || location == "junk") {
            div_id = location;
        } else {
            div_id = location + owner_string + type_string + age_string + color_string;
        }

        // Creation of the zone
        dojo.style(div_id, 'width', zone_width + 'px');
        dojo.style(div_id, 'height', card_dimensions.height + 'px');
        let zone = new ebg.zone();
        zone.create(this, div_id, card_dimensions.width, card_dimensions.height);
        zone.setPattern('grid');

        // Add information which identify the zone
        zone.location = new_location;
        zone.owner = owner;
        zone.HTML_class = HTML_class;
        zone.grouped_by_age_type_and_is_relic = grouped_by_age_type_and_is_relic;

        if (counter_method != null) {
            let counter_node: HTMLElement;
            if (location == 'board') {
                counter_node = $('pile_count' + owner_string + color_string);
            } else {
                counter_node = $(location + '_count' + owner_string + type_string + age_string + color_string);
            }
            zone.counter = new ebg.counter()
            zone.counter.create(counter_node);
            zone.counter.setValue(0);
            if (!counter_display_zero) {
                dojo.style(zone.counter.span, 'visibility', 'hidden');
            }
            zone.counter.method = counter_method;
            zone.counter.display_zero = counter_display_zero;
        }
        else {
            zone.counter = null;
        }

        return zone;
    }

    createAndAddToZone(zone: Zone, position, age, type, is_relic, id, start, card) {
        // id of the new item
        let visible_card: boolean;
        if (id === null) {
            // Recto
            visible_card = false;

            // For relics we use the real IDs (since there is only one of each age)
            if (parseInt(is_relic) == 1) {
                id = 212 + parseInt(age);
                // Create a new id based only on the visible properties of the card
            } else {
                id = this.uniqueIdForCard(age, type, is_relic);
            }
        } else {
            // verso
            if (zone.owner != 0 && zone.location == 'achievements' && !isFlag(id) && !isFountain(id) && !isMuseum(id)) {
                visible_card = false;
            } else {
                visible_card = true;
            }
        }
        // Create a new card and place it on start position
        let node = this.createCard(id, age, type, is_relic, zone.HTML_class, visible_card ? card : null);
        dojo.place(node, start);

        this.addToZone(zone, id, position, age, type, is_relic);
    }

    moveBetweenZones(zone_from: Zone, zone_to: Zone, id_from: number, id_to: number | null, card) {
        // Handle case where card is being melded from the bottom of the pile (e.g. Seikilos Epitaph)
        if (card.location_from == "board" && card.location_to == "board" && card.owner_from == card.owner_to) {
            this.removeFromZone(zone_from, id_from, false, card.age, card.type, card.is_relic);
            this.addToZone(zone_to, id_to, card.position_to, card.age, card.type, card.is_relic);
        } else if (id_from == id_to && (card.age !== null || isMuseum(card.id)) && zone_from.HTML_class == zone_to.HTML_class) {
            this.addToZone(zone_to, id_to, card.position_to, card.age, card.type, card.is_relic);
            this.removeFromZone(zone_from, id_from, false, card.age, card.type, card.is_relic);
        } else {
            this.createAndAddToZone(zone_to, card.position_to, card.age, card.type, card.is_relic, id_to, this.getCardHTMLId(id_from, card.age, card.type, card.is_relic, zone_from.HTML_class), card);
            this.removeFromZone(zone_from, id_from, true, card.age, card.type, card.is_relic);
        }
        this.updateDeckOpacities();
    }

    addToZone(zone: Zone, id, position, age, type, is_relic) {
        let HTML_id = this.getCardHTMLId(id, age, type, is_relic, zone.HTML_class);
        dojo.style(HTML_id, 'position', 'absolute');

        if (zone.location == 'revealed' && zone.items.length == 0) {
            dojo.style(zone.container_div, 'display', 'block');
        }

        // A relative position makes it easy to decide if this new card should go before or after another card.
        // We want the cards sorted by age, breaking ties by their type, and then breaking ties by placing non-relics first.
        let relative_position = ((age === null ? Infinity : parseInt(age) * 6) + parseInt(type)) * 2 + parseInt(is_relic);

        // Update weights before adding and find the right spot to put the card according to its position, and age for not board stock
        let weight: number = -1;
        let p = 0;
        for (let i = 0; i < zone.items.length; i++) {
            let item = zone.items[i];
            let item_age = this.getCardAgeFromHTMLId(item.id);
            let item_type = this.getCardTypeFromHTMLId(item.id);
            let item_is_relic = this.getCardIsRelicFromHTMLId(item.id);
            let item_relative_position = ((isNaN(item_age) ? Infinity : item_age * 6) + item_type) * 2 + item_is_relic;

            // We have not reached the group the card can be put into
            if (zone.grouped_by_age_type_and_is_relic && item_relative_position < relative_position) {
                continue;
            }

            // We found the spot where the card belongs
            if (weight == -1 && zone.grouped_by_age_type_and_is_relic && item_relative_position > relative_position || p == position) {
                weight = i;
            }

            if (weight != -1) { // Increment positions of the cards after
                item.weight++;
                dojo.style(item.id, 'z-index', item.weight)
            }
            p++;
        }
        if (weight == -1) { // No spot for the card has been found after running all the stock
            // The card must be placed on last position
            weight = zone.items.length;
        }

        // Add the card
        dojo.style(HTML_id, 'z-index', weight);
        zone.placeInZone(HTML_id, weight);

        if (zone.location == 'board') {
            this.refreshSplay(zone, zone.splay_direction);
        }
        zone.updateDisplay();

        // Update count if applicable
        if (zone.counter !== null) {
            // Update the value in the associated counter
            let delta;
            switch (zone.counter.method) {
                case ("COUNT"):
                    delta = 1;
                    break;
                case ("SUM"):
                    delta = parseInt(age);
                    break;
            }
            zone.counter.incValue(delta);
            if (!zone.counter.display_zero) {
                dojo.style(zone.counter.span, 'visibility', zone.counter.getValue() == 0 ? 'hidden' : 'visible');
            }
        }

        this.updateDeckOpacities();
    }

    removeFromZone(zone: Zone, id, destroy: boolean, age: number, type: number, is_relic) {
        let HTML_id = this.getCardHTMLId(id, age, type, is_relic, zone.HTML_class);

        // Update weights before removing
        let found = false;
        for (let i = 0; i < zone.items.length; i++) {
            let item = zone.items[i];
            if (found) {
                item.weight--;
                dojo.style(item.id, 'z-index', item.weight);
                continue;
            }
            if (item.id == HTML_id) {
                found = true;
            }
        }

        // Remove the card
        zone.removeFromZone(HTML_id, destroy);

        // Remove the space occupied by the card if needed
        if (zone.location == 'board') {
            this.refreshSplay(zone, zone.splay_direction);
        } else if (zone.location == 'revealed' && zone.items.length == 0) {
            zone = this.createZone('revealed', zone.owner, null, null, null); // Recreate the zone (Dunno why it does not work if I don't do that)
            dojo.style(zone.container_div, 'display', 'none');
        }
        zone.updateDisplay();

        // Update count if applicable
        if (zone.counter !== null) {
            // Update the value in the associated counter
            let delta;
            switch (zone.counter.method) {
                case ("COUNT"):
                    delta = -1;
                    break;
                case ("SUM"):
                    delta = -age;
                    break;
            }
            zone.counter.incValue(delta);
            if (!zone.counter.display_zero) {
                dojo.style(zone.counter.span, 'visibility', zone.counter.getValue() == 0 ? 'hidden' : 'visible');
            }
        }

        this.updateDeckOpacities();
    }

    setPlacementRules(zone: Zone, left_to_right: boolean) {
        let self = this;

        zone.itemIdToCoordsGrid = function (i: number, control_width: number) {
            let w = self.card_dimensions[this.HTML_class].width;
            let h = self.card_dimensions[this.HTML_class].height;

            let delta = self.delta[this.location];
            let n = self.num_cards_in_row.get(this.location)!;
            let x_beginning = left_to_right ? 0 : control_width - w;
            let delta_x = left_to_right ? delta.x : -delta.x;
            let delta_y = delta.y;
            let n_x = i % n;
            let n_y = Math.floor(i / n);

            return { 'x': x_beginning + delta_x * n_x, 'y': delta_y * n_y, 'w': w, 'h': h }
        }
    }

    setPlacementRulesForRelics() {
        let self = this;
        this.zone["relics"]["0"].itemIdToCoordsGrid = function (i: number, control_width: number) {
            let w = self.card_dimensions[this.HTML_class].width;
            let h = self.card_dimensions[this.HTML_class].height;

            let x = (i % 3) * (w + 5);
            if (i >= 3) {
                x = x + ((w + 5) / 2);
            }
            let y = Math.floor(i / 3) * (h + 5);

            return { 'x': x, 'y': y, 'w': w, 'h': h };
        }
    }

    setPlacementRulesForAvailableMuseums() {
        let self = this;
        this.zone["available_museums"]["0"].itemIdToCoordsGrid = function (i: number, control_width: number) {
            let w = self.card_dimensions[this.HTML_class].width;
            let h = self.card_dimensions[this.HTML_class].height;

            let x = 25 + (i % 3) * (w + 5);
            if (i >= 3) {
                x = x + ((w + 5) / 2);
            }
            let y = Math.floor(i / 3) * (h + 5);

            return { 'x': x, 'y': y, 'w': w, 'h': h };
        }
    }

    setPlacementRulesForPlayerMuseums(zone: Zone) {
        let self = this;
        zone.itemIdToCoordsGrid = function (i: number, control_width: number) {
            // Hide the museums under the artifacts
            let num_museums = 0;
            for (let j = 0; j <= i; j++) {
                if (isMuseum(self.getCardIdFromHTMLId(this.items[j].id))) {
                    num_museums++;
                }
            }

            let w = self.card_dimensions[this.HTML_class].width;
            let h = self.card_dimensions[this.HTML_class].height;

            let delta = self.delta[this.location];
            let n = self.num_cards_in_row.get(this.location)!;
            let x_beginning = 0;
            let delta_x = delta.x;
            let delta_y = delta.y;
            let n_x = (num_museums - 1) % n;
            let n_y = Math.floor((num_museums - 1) / n);

            return { 'x': x_beginning + delta_x * n_x, 'y': delta_y * n_y, 'w': w, 'h': h }
        }
    }

    // Reduce opacity of expansion decks if the accompanying base deck is empty.
    updateDeckOpacities() {
        // NOTE: We delay this by 2 seconds in order to give enough time for the cards move around. If
        // we discover that this is buggy or if we want to build a less hacky solution, we should pass
        // data from the server side instead of calculating the deck sizes using childElementCount.
        setTimeout(function () {
            for (let a = 1; a <= 11; a++) {
                let opacity = document.getElementById(`deck_0_${a}`)!.childElementCount > 0 ? '1.0' : '0.35';
                for (let t = 1; t <= 5; t++) {
                    let deck = document.getElementById(`deck_${t}_${a}`);
                    if (deck != null) {
                        deck.parentElement!.style.opacity = opacity;
                    }
                }
            }
        }, 2000);
    }

    setPlacementRulesForAchievements() {
        let self = this;
        this.zone["achievements"]["0"].itemIdToCoordsGrid = function (i: number, control_width: number) {
            let w = self.card_dimensions[this.HTML_class].width;
            let h = self.card_dimensions[this.HTML_class].height;

            let x = (i % 3) * (w + 5);
            let y = Math.floor(i / 3) * (h + 5);

            return { 'x': x, 'y': y, 'w': w, 'h': h }
        }
    }

    setPlacementRulesForSpecialAchievements() {
        let self = this;
        this.zone["special_achievements"]["0"].itemIdToCoordsGrid = function (i: number, control_width: number) {
            let w = self.card_dimensions[this.HTML_class].width;
            let h = self.card_dimensions[this.HTML_class].height;
            let x = 0;
            let y = 0;

            // Row of 3
            if (i % 5 < 3) {
                x = (i % 5) * (w + 5);
                y = Math.floor(i / 5) * 2 * (h + 5);
                // Row of 2
            } else {
                if (i % 5 == 3) {
                    x = (w + 5) / 2;
                } else {
                    x = (w + 5) / 2 + (w + 5);
                }
                y = h + 5 + Math.floor(i / 5) * 2 * (h + 5);
            }

            return { 'x': x, 'y': y, 'w': w, 'h': h }
        }
    }

    getPileIndicesWhichMustRemainVisible(zone: Zone, splay_direction: number, full_visible: boolean) {
        // Determine which cards must remain visible (skip calculations if all cards are going to be visible anyway)
        let indices: number[] = [];
        for (let i = 0; i < zone.items.length; i++) {
            let must_stay_visible = false;
            let card_id = this.getCardIdFromHTMLId(zone.items[i].id);
            let card = this.cards[card_id];
            if (full_visible) {
                must_stay_visible = true;
            } else if (i == zone.items.length - 1) { // top card
                must_stay_visible = true;
            } else if (splay_direction == 1 && card.spot_4 == 10) { // echo effect visible due to left splay
                must_stay_visible = true;
            } else if (splay_direction == 2 && (card.spot_1 == 10 || card.spot_2 == 10)) { // echo effect visible due to right splay
                must_stay_visible = true;
            } else if (splay_direction == 3 && (card.spot_2 == 10 || card.spot_3 == 10 || card.spot_4 == 10)) { // echo effect visible due to up splay
                must_stay_visible = true;
            } else if (splay_direction == 4 && (card.spot_1 == 10 || card.spot_2 == 10 || card.spot_3 == 10 || card.spot_4 == 10)) { // echo effect visible due to aslant splay
                must_stay_visible = true;
            }
            if (must_stay_visible) {
                indices.push(i);
            }
        }
        return indices;
    }

    refreshSplay(zone: Zone, splay_direction: number | string, force_full_visible = false) {
        let self = this;
        let full_visible = force_full_visible || this.view_full;
        splay_direction = Number(splay_direction);
        zone.splay_direction = splay_direction;

        let overlap = this.display_mode ? this.expanded_overlap_for_splay : this.compact_overlap_for_splay;
        let overlap_if_expanded = this.expanded_overlap_for_splay;

        let visible_indices = this.getPileIndicesWhichMustRemainVisible(zone, splay_direction, full_visible);

        // Compute new width of zone
        let width: number;
        if (splay_direction == 0 || splay_direction == 3 || full_visible) {
            width = this.card_dimensions[zone.HTML_class].width;
        } else {
            let calculateWidth = function (small_overlap: number, big_overlap: number) {
                return self.card_dimensions[zone.HTML_class].width + (zone.items.length - visible_indices.length) * small_overlap + (visible_indices.length - 1) * big_overlap;
            };
            // Shrink overlap if the pile is going to be too wide
            let max_total_width = Number(dojo.style('player_' + zone.owner, 'width')) - 25;
            let compact_overlap = this.compact_overlap_for_splay;
            // If compact mode isn't enough, then we also need to reduce the visibility on cards with echo effects
            if (calculateWidth(compact_overlap, overlap_if_expanded) > max_total_width) {
                overlap = compact_overlap;
                overlap_if_expanded = (max_total_width - self.card_dimensions[zone.HTML_class].width - (zone.items.length - visible_indices.length) * compact_overlap) / (visible_indices.length - 1);
            } else if (calculateWidth(overlap, overlap_if_expanded) > max_total_width) {
                overlap = (max_total_width - self.card_dimensions[zone.HTML_class].width - (visible_indices.length - 1) * overlap_if_expanded) / (zone.items.length - visible_indices.length);
            }
            width = calculateWidth(overlap, overlap_if_expanded);
        }
        dojo.setStyle(zone.container_div, 'width', width + "px");

        zone.itemIdToCoordsGrid = function (i: number, control_width: number) {
            let w = self.card_dimensions[this.HTML_class].width;
            let h = self.card_dimensions[this.HTML_class].height;
            let x_beginning = 0;
            let delta_x = 0;
            let delta_x_if_expanded = 0;
            let delta_y = 0;
            let delta_y_if_expanded = 0;
            let num_cards_expanded = 0;

            if (full_visible) {
                delta_y = h + 5;
                delta_y_if_expanded = h + 5;
                num_cards_expanded = i;
            } else {
                for (let j = 0; j < i; j++) {
                    if (visible_indices.indexOf(j) >= 0) {
                        num_cards_expanded++;
                    }
                }
                switch (splay_direction) {
                    case 0: // Unsplayed
                        delta_y = self.overlap_for_unsplayed;
                        delta_y_if_expanded = self.overlap_for_unsplayed;
                        break;
                    case 1: // Splayed left
                        x_beginning = width - w;
                        delta_x = -overlap;
                        delta_x_if_expanded = -overlap_if_expanded;
                        break;
                    case 2: // Splayed right
                        delta_x = overlap;
                        delta_x_if_expanded = overlap_if_expanded;
                        break;
                    case 3: // Splayed up
                        delta_y = overlap;
                        delta_y_if_expanded = overlap_if_expanded;
                        break;
                    case 4: // Splayed aslant
                        delta_x = overlap;
                        delta_x_if_expanded = overlap_if_expanded;
                        delta_y = overlap;
                        delta_y_if_expanded = overlap_if_expanded;
                        break;
                    default:
                        break;
                }
            }
            let num_cards_not_expanded = i - num_cards_expanded;
            let x = x_beginning + (delta_x * num_cards_not_expanded) + (delta_x_if_expanded * num_cards_expanded);
            let y = 0;
            if (full_visible) {
                y = delta_y * (this.items.length - 1 - i);
            } else if (splay_direction == 0) {
                y = delta_y * i;
            } else if (splay_direction == 1 || splay_direction == 2) {
                y = 0;
            } else {
                // When splayed up or aslant, we need to count the cards above instead of below
                num_cards_expanded = 0;
                for (let j = i + 1; j < this.items.length; j++) {
                    if (visible_indices.indexOf(j - 1) >= 0) {
                        num_cards_expanded++;
                    }
                }
                num_cards_not_expanded = this.items.length - i - num_cards_expanded - 1;
                y = delta_y * num_cards_not_expanded + delta_y_if_expanded * num_cards_expanded;
            }
            return { 'x': x, 'y': y, 'w': w, 'h': h };
        }

        zone.updateDisplay();
    }

    /*
    * Player panel management
    */
    givePlayerActionCard(player_id: number, action_number: number) {
        dojo.addClass('action_indicator_' + player_id, 'action_card');
        let action_text = action_number == 0 ? _('Free Action') : action_number == 1 ? _('First Action') : _('Second Action');
        let div_action_text = this.createAdjustedContent(action_text, 'action_text', '', 12);
        $('action_indicator_' + player_id).innerHTML = div_action_text;
    }

    destroyActionCard() {
        let action_indicators = dojo.query('.action_indicator');
        action_indicators.forEach(function (node: any) {
            node.innerHTML = "";
        });
        action_indicators.removeClass('action_card');
    }

    ///////////////////////////////////////////////////
    //// Player's action

    /*
    
        Here, you are defining methods to handle player's action (ex: results of mouse click on 
        game objects).
        
        Most of the time, these methods:
        _ check the action is possible at this game state.
        _ make a call to the game server
    
    */

    action_clicForInitialMeld(event: any) {
        if (!this.checkAction('initialMeld')) {
            return;
        }
        this.deactivateClickEvents();
        this.addTooltipsWithoutActionsToMyHand();
        this.addTooltipsWithoutActionsToMyBoard();

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let card_id = this.getCardIdFromHTMLId(HTML_id);
        dojo.addClass(HTML_id, "selected");

        let cards_in_hand = this.selectMyCardsInHand();
        this.off(cards_in_hand, 'onclick');
        this.on(cards_in_hand, 'onclick', 'action_clickForUpdatedInitialMeld');

        let self = this;
        this.performServerAction("initialMeld", {
                card_id: card_id
            }, (isError) => { self.resurrectClickEvents(isError); });
    }

    action_clickForUpdatedInitialMeld(event: any) {
        this.deactivateClickEvents();
        this.addTooltipsWithoutActionsToMyHand();
        this.addTooltipsWithoutActionsToMyBoard();

        dojo.query(".selected").removeClass("selected");
        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let card_id = this.getCardIdFromHTMLId(HTML_id);
        dojo.addClass(HTML_id, "selected");

        let self = this;
        this.performServerAction("updateInitialMeld", {
                card_id: card_id
            }, (isError) => { self.resurrectClickEvents(isError); });
    }

    action_clicForSeizeRelicToHand() {
        if (!this.checkAction('seizeRelicToHand')) {
            return;
        }
        this.deactivateClickEvents();
        let self = this;
        this.performServerAction("seizeRelicToHand", {
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clicForSeizeRelicToAchievements() {
        if (!this.checkAction('seizeRelicToAchievements')) {
            return;
        }
        this.deactivateClickEvents();
        let self = this;
        this.performServerAction("seizeRelicToAchievements", {
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clicForPassSeizeRelic() {
        if (!this.checkAction('passSeizeRelic')) {
            return;
        }
        this.deactivateClickEvents();
        let self = this;
        this.performServerAction("passSeizeRelic", {
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clicForDogmaArtifact() {
        if (!this.checkAction('dogmaArtifactOnDisplay')) {
            return;
        }
        this.deactivateClickEvents();
        let self = this;
        this.performServerAction("dogmaArtifactOnDisplay", {
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clicForReturnArtifact() {
        if (!this.checkAction('returnArtifactOnDisplay')) {
            return;
        }
        this.deactivateClickEvents();
        let self = this;
        this.performServerAction("returnArtifactOnDisplay", {
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clicForPassArtifact() {
        if (!this.checkAction('passArtifactOnDisplay')) {
            return;
        }
        this.deactivateClickEvents();
        let self = this;
        this.performServerAction("passArtifactOnDisplay", {
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clickForPassPromote() {
        if (!this.checkAction('passPromoteCard')) {
            return;
        }
        this.deactivateClickEvents();
        let self = this;
        this.performServerAction("passPromoteCard", {
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clickForPromote(event: any) {
        if (!this.checkAction('promoteCard')) {
            return;
        }

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let card_id = this.getCardIdFromHTMLId(HTML_id);
        let self = this;
        this.performServerAction("promoteCard", {
                card_id: card_id
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clickCardBackForPromote(event: any) {
        if (!this.checkAction('promoteCard')) {
            return;
        }

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let card_id = this.getCardIdFromHTMLId(HTML_id);
        let age = this.getCardAgeFromHTMLId(HTML_id);
        let type = this.getCardTypeFromHTMLId(HTML_id);
        let is_relic = this.getCardIsRelicFromHTMLId(HTML_id);
        let owner = this.player_id;
        let location = 'forecast';
        let zone = this.getZone(location, owner, undefined, age);
        let position = this.getCardPositionFromId(zone, card_id, age, type, is_relic);
        let self = this;
        this.performServerAction("promoteCardBack", {
                owner: owner,
                location: location,
                age: age,
                type: type,
                is_relic: is_relic,
                position: position
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clickForPassDogmaPromoted() {
        if (!this.checkAction('passDogmaPromotedCard')) {
            return;
        }
        this.deactivateClickEvents();
        let self = this;
        this.performServerAction("passDogmaPromotedCard", {
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clickForDogmaPromoted() {
        if (!this.checkAction('dogmaPromotedCard')) {
            return;
        }
        this.deactivateClickEvents();
        let self = this;
        this.performServerAction("dogmaPromotedCard", {
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clickButtonForAchieveStandardAchievement(event: any) {
        if (!this.checkAction('achieve')) {
            return;
        }
        this.deactivateClickEvents();

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let age = HTML_id.split("_")[2];

        let self = this;
        this.performServerAction("achieve", {
                owner: 0,
                location: 'achievements',
                age: age,
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clickButtonForAchieveSecret(event: any) {
        if (!this.checkAction('achieve')) {
            return;
        }
        this.deactivateClickEvents();

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let age = HTML_id.split("_")[2];

        let self = this;
        this.performServerAction("achieve", {
                owner: this.player_id,
                location: 'safe',
                age: age,
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clickCardBackForAchieve(event: any) {
        if (!this.checkAction('achieve')) {
            return;
        }
        this.deactivateClickEvents();

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let card_id = this.getCardIdFromHTMLId(HTML_id);
        let age = this.getCardAgeFromHTMLId(HTML_id);
        let type = this.getCardTypeFromHTMLId(HTML_id);
        let is_relic = this.getCardIsRelicFromHTMLId(HTML_id);

        // Search the zone containing that card
        let zone_container = event.currentTarget.parentNode;
        let zone_infos = dojo.getAttr(zone_container, 'id').split('_');
        let location = zone_infos[0];
        let owner = location == 'deck' ? 0 : zone_infos[1];
        if (!owner) {
            owner = 0;
        }
        let zone = this.getZone(location, owner, type, age);

        let position = this.getCardPositionFromId(zone, card_id, age, type, is_relic);
        let self = this;
        this.performServerAction("achieveCardBack", {
                owner: owner,
                location: location,
                age: age,
                type: type,
                is_relic: is_relic,
                position: position
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clicForDraw(event: any) {
        if (!this.checkAction('draw')) {
            return;
        }
        this.deactivateClickEvents();

        let self = this;
        this.performServerAction("draw", {
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clickMeld(event: any) {
        this.stopActionTimer();
        this.deactivateClickEvents();

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let card_id = dojo.attr(HTML_id, 'card_id');
        let card_name = this.cards[card_id].name;

        $('pagemaintitletext').innerHTML = dojo.string.substitute(_("Meld ${card_name}?"), { 'card_name': _(card_name) });

        // Add cancel button
        this.addActionButton("meld_cancel_button", _("Cancel"), "action_cancelMeld");
        dojo.removeClass("meld_cancel_button", 'bgabutton_blue');
        dojo.addClass("meld_cancel_button", 'bgabutton_red');

        // Add confirm button
        this.addActionButton("meld_confirm_button", _("Confirm"), "action_manuallyConfirmMeld");

        $("meld_confirm_button").innerHTML = _("Confirm");
        dojo.attr('meld_confirm_button', 'html_id', HTML_id);

        // When confirmation is disabled in game preferences, click the confirmation button instantly
        let wait_time = 0;

        // Short timer (3 seconds)
        if (this.bga.userPreferences.get(101) == 2) {
            wait_time = 2;

            // Medium timer (5 seconds)
        } else if (this.bga.userPreferences.get(101) == 3) {
            wait_time = 4;

            // Long timer (10 seconds)
        } else if (this.bga.userPreferences.get(101) == 4) {
            wait_time = 9;
        }

        this.startActionTimer("meld_confirm_button", wait_time, this.action_confirmMeld, HTML_id);
    }

    action_cancelMeld(event: any) {
        this.stopActionTimer();
        this.resurrectClickEvents(true);
        dojo.destroy("meld_cancel_button");
        dojo.destroy("meld_confirm_button");
    }

    action_manuallyConfirmMeld(event: any) {
        this.stopActionTimer();
        let HTML_id = dojo.attr('meld_confirm_button', 'html_id');
        this.action_confirmMeld(HTML_id);
    }

    action_confirmMeld(HTML_id: string) {
        if (!this.checkAction('meld')) {
            return;
        }

        dojo.destroy("meld_cancel_button");
        dojo.destroy("meld_confirm_button");

        let card_id = this.getCardIdFromHTMLId(HTML_id);
        let self = this;
        this.performServerAction("meld", {
                card_id: card_id
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clickDogma(event_or_html_id: any, via_alternate_prompt: string | null = null, card_id_to_return: number | null = null) {
        if (via_alternate_prompt == null) {
            this.stopActionTimer();
            this.deactivateClickEvents();
        }

        let HTML_id = event_or_html_id.currentTarget ? this.getCardHTMLIdFromEvent(event_or_html_id) : event_or_html_id;
        dojo.attr(HTML_id, 'card_id_to_return', card_id_to_return);
        let card_id = dojo.attr(HTML_id, 'card_id');
        let card = this.cards[card_id];

        if (card_id_to_return == null) {
            $('pagemaintitletext').innerHTML = dojo.string.substitute(
                _("Dogma ${age} ${card_name}?"),
                {
                    'age': this.square('N', 'age', card.age, 'type_' + card.type),
                    'card_name': _(card.name)
                }
            );
        } else {
            let card_to_return = this.cards[card_id_to_return];
            $('pagemaintitletext').innerHTML = dojo.string.substitute(
                _("Dogma ${dogma_age} ${dogma_card_name} by returning ${return_age} ${return_card_name}?"),
                {
                    'dogma_age': this.square('N', 'age', card.age, 'type_' + card.type),
                    'dogma_card_name': _(card.name),
                    'return_age': this.square('N', 'age', card_to_return.age, 'type_' + card_to_return.type),
                    'return_card_name': _(card_to_return.name)
                }
            );
        }

        // Add cancel button
        this.addActionButton("dogma_cancel_button", _("Cancel"), "action_cancelDogma");
        dojo.removeClass("dogma_cancel_button", 'bgabutton_blue');
        dojo.addClass("dogma_cancel_button", 'bgabutton_red');

        // Add confirm button for timer
        this.addActionButton("dogma_confirm_timer_button", _("Confirm"), "action_manuallyConfirmTimerDogma");

        $("dogma_confirm_timer_button").innerHTML = _("Confirm");
        if (via_alternate_prompt == 'endorse') {
            dojo.attr('dogma_confirm_timer_button', 'html_id', dojo.attr(HTML_id, 'html_id'));
            dojo.destroy("dogma_without_endorse_button");
        } else {
            dojo.attr('dogma_confirm_timer_button', 'html_id', HTML_id);
        }

        // When confirmation is disabled in game preferences, click the confirmation button instantly
        let wait_time = 0;

        // Short timer (3 seconds)
        if (this.bga.userPreferences.get(100) == 2) {
            wait_time = 2;

            // Medium timer (5 seconds)
        } else if (this.bga.userPreferences.get(100) == 3) {
            wait_time = 4;

            // Long timer (10 seconds)
        } else if (this.bga.userPreferences.get(100) == 4) {
            wait_time = 9;
        }

        this.startActionTimer("dogma_confirm_timer_button", wait_time, this.action_manuallyConfirmTimerDogma);
    }

    action_cancelDogma(event: any) {
        this.stopActionTimer();
        this.resurrectClickEvents(true);
        dojo.destroy("dogma_cancel_button");
        dojo.destroy("dogma_confirm_timer_button");
        dojo.destroy("dogma_confirm_warning_button");
    }

    action_manuallyConfirmTimerDogma(event: any) {
        this.stopActionTimer();
        let HTML_id = dojo.attr('dogma_confirm_timer_button', 'html_id');

        let card_id = dojo.attr(HTML_id, 'card_id');
        let card = this.cards[card_id];
        let sharing_players = dojo.attr(HTML_id, 'sharing_players');
        if (dojo.attr(HTML_id, 'no_effect')) {
            $('pagemaintitletext').innerHTML = dojo.string.substitute(_("Are you sure you want to dogma ${age} ${card_name}? It will have no effect."),
                {
                    'age': this.square('N', 'age', card.age, 'type_' + card.type),
                    'card_name': _(card.name)
                }
            );
            dojo.destroy("dogma_confirm_timer_button");
            this.addActionButton("dogma_confirm_warning_button", _("Confirm"), "action_manuallyConfirmWarningDogma");
            dojo.attr('dogma_confirm_warning_button', 'html_id', HTML_id);
        } else if (this.bga.userPreferences.get(102) == 2 && sharing_players.split(',').filter((player_id) => player_id != '' && player_id != this.player_id).length > 0) {
            $('pagemaintitletext').innerHTML = dojo.string.substitute(_("Are you sure you want to dogma ${age} ${card_name}? ${players} will share the effect(s)."),
                {
                    'age': this.square('N', 'age', card.age, 'type_' + card.type),
                    'card_name': _(card.name),
                    'players': this.getOtherPlayersCommaSeparated(sharing_players.split(','))
                }
            );
            dojo.destroy("dogma_confirm_timer_button");
            this.addActionButton("dogma_confirm_warning_button", _("Confirm"), "action_manuallyConfirmWarningDogma");
            dojo.attr('dogma_confirm_warning_button', 'html_id', HTML_id);
        } else {
            this.action_confirmDogma(HTML_id);
        }
    }

    action_manuallyConfirmWarningDogma(event: any) {
        let HTML_id = dojo.attr('dogma_confirm_warning_button', 'html_id');
        this.action_confirmDogma(HTML_id);
    }

    action_confirmDogma(HTML_id: string) {
        if (!this.checkAction('dogma')) {
            return;
        }

        dojo.destroy("dogma_cancel_button");
        dojo.destroy("dogma_confirm_timer_button");
        dojo.destroy("dogma_confirm_warning_button");

        let card_id = this.getCardIdFromHTMLId(HTML_id);
        let payload: any = {
            card_id: card_id,
        };
        let card_id_to_return = dojo.attr(HTML_id, 'card_id_to_return');
        if (card_id_to_return != null && card_id_to_return != "null") {
            payload["card_id_to_return"] = parseInt(card_id_to_return);
        }
        let self = this;
        this.performServerAction("dogma", payload, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clickNonAdjacentDogma(event: any) {
        this.deactivateClickEvents();

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let card_id = dojo.attr(HTML_id, 'card_id');
        let card = this.cards[card_id];
        $('pagemaintitletext').innerHTML = dojo.string.substitute(_("Dogma ${age} ${card_name} by returning a card from your hand"), { 'age': this.square('N', 'age', card.age, 'type_' + card.type), 'card_name': _(card.name) });

        // Add cancel button
        this.addActionButton("non_adjacent_dogma_cancel_button", _("Cancel"), "action_cancelNonAdjacentDogma");
        dojo.removeClass("non_adjacent_dogma_cancel_button", 'bgabutton_blue');
        dojo.addClass("non_adjacent_dogma_cancel_button", 'bgabutton_red');

        // Make cards in hand clickable
        let cards_to_return = this.selectMyCardsInHand();
        cards_to_return.addClass("clickable");
        cards_to_return.addClass("mid_dogma");
        this.on(cards_to_return, 'onclick', 'action_confirmNonAdjacentDogma');
        cards_to_return.forEach(function (node: any) {
            dojo.attr(node, 'card_to_dogma_html_id', HTML_id);
        });
        this.addTooltipsWithoutActionsToMyHand();
    }

    action_cancelNonAdjacentDogma(event: any) {
        this.resurrectClickEvents(true);
        dojo.destroy("non_adjacent_dogma_cancel_button");
        dojo.destroy("non_adjacent_dogma_button");
        let cards_in_hand = this.selectMyCardsInHand();
        cards_in_hand.removeClass("mid_dogma");
        this.off(cards_in_hand, 'onclick');
        this.on(cards_in_hand, 'onclick', 'action_clickMeld');
    }

    action_confirmNonAdjacentDogma(event: any) {
        $('pagemaintitletext').innerHTML = this.erased_pagemaintitle_text;
        dojo.destroy("non_adjacent_dogma_cancel_button");

        // Do a partial this.deactivateClickEvents() without overwriting the saved state of the clickable elements
        this.off(dojo.query(".mid_dogma"), 'onclick');
        dojo.query(".clickable").removeClass("clickable");
        dojo.query(".mid_dogma").removeClass("mid_dogma");

        let card_to_return_html_id = this.getCardHTMLIdFromEvent(event);
        let card_to_dogma_html_id = dojo.attr(card_to_return_html_id, 'card_to_dogma_html_id');
        let card_id_to_return = this.getCardIdFromHTMLId(card_to_return_html_id);
        this.action_clickDogma(card_to_dogma_html_id, /*via_alternate_prompt=*/ 'nonAdjacentDogma', card_id_to_return);
    }

    action_clickEndorse(event: any) {
        this.deactivateClickEvents();

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let card_id = dojo.attr(HTML_id, 'card_id');
        let card = this.cards[card_id];
        let max_age_for_endorse_payment = dojo.attr(HTML_id, 'max_age_for_endorse_payment');
        if (this.gamedatas.fourth_edition) {
            $('pagemaintitletext').innerHTML = dojo.string.substitute(_("Endorse ${age} ${card_name} by selecting a card of value ${junk_age} or lower from your hand to junk"), { 'age': this.square('N', 'age', card.age, 'type_' + card.type), 'card_name': _(card.name), 'junk_age': this.square('N', 'age', max_age_for_endorse_payment) });
        } else {
            $('pagemaintitletext').innerHTML = dojo.string.substitute(_("Endorse ${age} ${card_name} by selecting a card of value ${tuck_age} or lower from your hand to tuck"), { 'age': this.square('N', 'age', card.age, 'type_' + card.type), 'card_name': _(card.name), 'tuck_age': this.square('N', 'age', max_age_for_endorse_payment) });
        }

        // Add cancel button
        this.addActionButton("endorse_cancel_button", _("Cancel"), "action_cancelEndorse");
        dojo.removeClass("endorse_cancel_button", 'bgabutton_blue');
        dojo.addClass("endorse_cancel_button", 'bgabutton_red');

        // Add button to dogma without endorsing
        this.addActionButton("dogma_without_endorse_button", _("Dogma without endorse"), "action_dogmaWithoutEndorse");
        dojo.attr('dogma_without_endorse_button', 'html_id', HTML_id);
        dojo.attr('dogma_without_endorse_button', 'card_id', card_id);

        // Make cards for payment clickable
        let payment_cards = this.selectMyCardsEligibleForEndorsedDogmaPayment(max_age_for_endorse_payment);
        payment_cards.addClass("clickable");
        payment_cards.addClass("mid_dogma");
        this.on(payment_cards, 'onclick', 'action_confirmEndorse');
        payment_cards.forEach(function (node: any) {
            dojo.attr(node, 'card_to_endorse_id', card_id);
            dojo.attr(node, 'card_to_endorse_html_id', HTML_id);
        });
    }

    action_cancelEndorse(event: any) {
        this.resurrectClickEvents(true);
        dojo.destroy("endorse_cancel_button");
        dojo.destroy("dogma_without_endorse_button");
        dojo.destroy("endorse_button");
        dojo.destroy("endorse_confirm_warning_button");
        let cards_in_hand = this.selectMyCardsInHand();
        cards_in_hand.removeClass("mid_dogma");
        this.off(cards_in_hand, 'onclick');
        this.on(cards_in_hand, 'onclick', 'action_clickMeld');
    }

    action_dogmaWithoutEndorse(event: any) {
        $('pagemaintitletext').innerHTML = this.erased_pagemaintitle_text;
        dojo.destroy("endorse_cancel_button");

        // Do a partial this.deactivateClickEvents() without overwriting the saved state of the clickable elements
        this.off(dojo.query(".mid_dogma"), 'onclick');
        dojo.query(".clickable").removeClass("clickable");
        dojo.query(".mid_dogma").removeClass("mid_dogma");

        this.action_clickDogma(event, /*via_alternate_prompt=*/ 'endorse');
    }

    action_confirmEndorse(event: any) {
        if (!this.checkAction('endorse')) {
            return;
        }

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let payment_card_id = this.getCardIdFromHTMLId(HTML_id);
        let card_to_endorse_id = dojo.attr(HTML_id, 'card_to_endorse_id');
        let card_to_endorse_html_id = dojo.attr(HTML_id, 'card_to_endorse_html_id');
        let sharing_players = dojo.attr(card_to_endorse_html_id, 'sharing_players') || '';

        if (this.gamedatas.fourth_edition && this.bga.userPreferences.get(102) == 2 && sharing_players.split(',').some((player_id) => player_id != '' && player_id != this.player_id)) {
            let card = this.cards[card_to_endorse_id];
            $('pagemaintitletext').innerHTML = dojo.string.substitute(_("Are you sure you want to dogma ${age} ${card_name}? ${players} will share the effect(s)."), {
                'age': this.square('N', 'age', card.age, 'type_' + card.type),
                'card_name': _(card.name),
                'players': this.getOtherPlayersCommaSeparated(sharing_players.split(','))
            });
            this.off(dojo.query(".mid_dogma"), 'onclick');
            dojo.query(".clickable").removeClass("clickable");
            dojo.destroy("dogma_without_endorse_button");
            this.addActionButton("endorse_confirm_warning_button", _("Confirm"), "action_confirmWarningEndorse");
            dojo.attr('endorse_confirm_warning_button', 'card_to_endorse_id', card_to_endorse_id);
            dojo.attr('endorse_confirm_warning_button', 'payment_card_id', payment_card_id);
            return;
        }

        this.performEndorse(card_to_endorse_id, payment_card_id);
    }

    action_confirmWarningEndorse(event: any) {
        this.performEndorse(
            dojo.attr('endorse_confirm_warning_button', 'card_to_endorse_id'),
            dojo.attr('endorse_confirm_warning_button', 'payment_card_id')
        );
    }

    performEndorse(card_to_endorse_id: number, payment_card_id: number) {
        if (!this.checkAction('endorse')) {
            return;
        }
        dojo.destroy("endorse_cancel_button");
        dojo.destroy("dogma_without_endorse_button");
        dojo.destroy("endorse_confirm_warning_button");

        let self = this;
        this.performServerAction("endorse", {
                card_to_endorse_id: card_to_endorse_id,
                payment_card_id: payment_card_id
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clickForChooseFront(event: any) {
        this.stopActionTimer();
        this.deactivateClickEvents();

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let warning = dojo.attr(HTML_id, 'warning');

        $('pagemaintitletext').innerHTML = warning;

        // Add cancel button
        this.addActionButton("choose_front_cancel_button", _("Cancel"), "action_cancelChooseFront");
        dojo.removeClass("choose_front_cancel_button", 'bgabutton_blue');
        dojo.addClass("choose_front_cancel_button", 'bgabutton_red');

        // Add confirm button
        this.addActionButton("choose_front_confirm_button", _("Confirm"), "action_manuallyConfirmChooseFront");
        $("choose_front_confirm_button").innerHTML = _("Confirm");
        dojo.attr('choose_front_confirm_button', 'html_id', HTML_id);

        // TODO(LATER): If the card doesn't have a warning, add a confirmation button with a countdown timer.
    }

    action_cancelChooseFront(event: any) {
        this.stopActionTimer();
        this.resurrectClickEvents(true);
        dojo.destroy("choose_front_cancel_button");
        dojo.destroy("choose_front_confirm_button");
    }

    action_manuallyConfirmChooseFront(event: any) {
        this.stopActionTimer();
        let HTML_id = dojo.attr('choose_front_confirm_button', 'html_id');
        this.action_confirmChooseFront(HTML_id);
    }

    action_confirmChooseFront(HTML_id: string) {
        if (!this.checkAction('choose')) {
            return;
        }
        // If the piles were forcibly made visible, collapse them
        for (let player_id in this.players) {
            for (let color = 0; color < 5; color++) {
                let zone = this.zone["board"][player_id][color];
                this.refreshSplay(zone, zone.splay_direction, /*force_full_visible=*/ false);
            }
        }

        let card_id = this.getCardIdFromHTMLId(HTML_id);

        let self = this;
        this.performServerAction("choose", {
                card_id: card_id
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    // TODO(LATER): Remove this once we have a personal preference for confirming card choices.
    action_clicForChoose(event: any) {
        this.deactivateClickEvents();

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        this.action_confirmChooseFront(HTML_id);
    }

    action_clicForChooseRecto(event: any) {
        if (!this.checkAction('choose')) {
            return;
        }
        this.deactivateClickEvents();

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let card_id = this.getCardIdFromHTMLId(HTML_id);
        let age = this.getCardAgeFromHTMLId(HTML_id);
        let type = this.getCardTypeFromHTMLId(HTML_id);
        let is_relic = this.getCardIsRelicFromHTMLId(HTML_id);

        // Search the zone containing that card
        let zone_container = event.currentTarget.parentNode;
        let zone_infos = dojo.getAttr(zone_container, 'id').split('_');
        let location = zone_infos[0];
        let owner = location == 'deck' ? 0 : zone_infos[1];
        if (!owner) {
            owner = 0;
        }
        let zone = this.getZone(location, owner, type, age);

        // Search the position the card is
        let position = this.getCardPositionFromId(zone, card_id, age, type, is_relic);

        let self = this;
        this.performServerAction("chooseRecto", {
                owner: owner,
                location: location,
                age: age,
                type: type,
                is_relic: is_relic,
                position: position
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clickButtonToDecreaseIntegers(event: any) {
        if (!this.checkAction('choose')) {
            return;
        }
        let current_lowest_integer = parseInt(document.getElementById("choice_0")!.innerText);
        if (current_lowest_integer > 0) {
            for (let i = 0; i < 6; i++) {
                document.getElementById("choice_" + i)!.innerText = (current_lowest_integer - 1 + i).toString();
            }
            if (current_lowest_integer == 1) {
                dojo.byId('decrease_integers').style.display = 'none';
            }
            dojo.byId('increase_integers').style.display = 'inline-block';
        }
    }

    action_clickButtonToIncreaseIntegers(event: any) {
        if (!this.checkAction('choose')) {
            return;
        }
        let current_lowest_integer = parseInt(document.getElementById("choice_0")!.innerText);
        if (current_lowest_integer < 995) {
            for (let i = 0; i < 6; i++) {
                document.getElementById("choice_" + i)!.innerText = (current_lowest_integer + 1 + i).toString();
            }
            dojo.byId('decrease_integers').style.display = 'inline-block';
            if (current_lowest_integer == 994) {
                dojo.byId('increase_integers').style.display = 'none';
            }
        }
    }

    action_clicForChooseSpecialOption(event: any) {
        if (!this.checkAction('choose')) {
            return;
        }

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let choice = HTML_id.substr(7)

        if (this.choose_two_colors) {
            if (this.first_chosen_color === null) {
                this.first_chosen_color = choice;
                dojo.destroy(event.target); // Destroy the button
                let query = dojo.query('#pagemaintitletext > span[style]');
                let You = query[query.length - 1].outerHTML;
                $('pagemaintitletext').innerHTML = dojo.string.substitute(_("${You} still must choose one color"), { 'You': You });
                return;
            }
            choice = Math.pow(2, this.first_chosen_color) + Math.pow(2, choice); // Set choice as encoded value for the array of the two chosen colors
            this.first_chosen_color = null;
        } else if (this.choose_three_colors) {
            if (this.first_chosen_color === null) {
                this.first_chosen_color = choice;
                dojo.destroy(event.target); // Destroy the button
                let query = dojo.query('#pagemaintitletext > span[style]');
                let You = query[query.length - 1].outerHTML;
                $('pagemaintitletext').innerHTML = dojo.string.substitute(_("${You} still must choose two colors"), { 'You': You });
                return;
            }
            if (this.second_chosen_color === null) {
                this.second_chosen_color = choice;
                dojo.destroy(event.target); // Destroy the button
                let query = dojo.query('#pagemaintitletext > span[style]');
                let You = query[query.length - 1].outerHTML;
                $('pagemaintitletext').innerHTML = dojo.string.substitute(_("${You} still must choose one color"), { 'You': You });
                return;
            }
            choice = Math.pow(2, this.second_chosen_color) + Math.pow(2, this.first_chosen_color) + Math.pow(2, choice); // Set choice as encoded value for the array of the three chosen colors
            this.first_chosen_color = null;
            this.second_chosen_color = null;
        } else if (this.choose_integer) {
            choice = parseInt(document.getElementById(HTML_id)!.innerText);
        }

        this.deactivateClickEvents();

        let self = this;
        this.performServerAction("chooseSpecialOption", {
                choice: choice
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clicForPassOrStop() {
        if (!this.checkAction('choose')) {
            return;
        }
        if (this.publication_permutations_done !== null) { // Special code for Publication: undo the changes the player made to his board
            this.publicationClicForUndoingSwaps();
            for (let color = 0; color < 5; color++) {
                let zone = this.zone["board"][this.player_id][color];
                this.refreshSplay(zone, zone.splay_direction, /*force_full_visible=*/ false);
            }
            this.on(dojo.query('#change_display_mode_button'), 'onclick', 'toggle_displayMode');
            this.publication_permuted_zone = null;
            this.publication_permutations_done = null;
            this.publication_original_items = null;
        }
        else if (this.color_pile !== null) { // Special code where a stack needed to be selected
            let zone = this.zone["board"][this.player_id][this.color_pile];
            this.refreshSplay(zone, zone.splay_direction, /*force_full_visible=*/ false);
        }

        this.deactivateClickEvents();
        let self = this;
        this.performServerAction("choose", {
                card_id: -1
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_clicForSplay(event: any) {
        if (!this.checkAction('choose')) {
            return;
        }
        this.deactivateClickEvents();

        let HTML_id = this.getCardHTMLIdFromEvent(event);
        let color = HTML_id.substr(6)
        let self = this;
        this.performServerAction("choose", {
                card_id: this.getCardIdFromHTMLId(this.zone["board"][this.player_id][color].items[0].id) // A choose for splay is equivalent as selecting a board card of the right color, by design
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    action_publicationClicForRearrange(event: any) {
        if (!this.checkAction('choose')) {
            return;
        }

        let permuted_color = this.publication_permuted_zone!.container_div.slice(-1);
        let permutations_done: string[] = [];
        for (let i = 0; i < this.publication_permutations_done!.length; i++) {
            let permutation = this.publication_permutations_done![i];
            permutations_done.push(permutation.position + "," + permutation.delta);
        }

        this.publicationResetInterface();

        for (let color = 0; color < 5; color++) {
            let zone = this.zone["board"][this.player_id][color];
            this.refreshSplay(zone, zone.splay_direction, /*force_full_visible=*/ false);
        }
        this.on(dojo.query('#change_display_mode_button'), 'onclick', 'toggle_displayMode');
        //dojo.style('change_display_mode_button', {'display': 'initial'}); // Show back the button used for changing the display

        this.publication_permuted_zone = null;
        this.publication_permutations_done = null;
        this.publication_original_items = null;

        this.deactivateClickEvents();

        let self = this;
        this.performServerAction("publicationRearrange", {
                color: permuted_color,
                permutations_done: permutations_done.join(";"),
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    publicationClicForMove(event: any) {
        let HTML_id = this.getCardHTMLIdFromEvent(event);

        let arrow_up = $('publication_arrow_up');
        let arrow_down = $('publication_arrow_down');
        if (!arrow_up) {
            arrow_up = dojo.create('button', { 'id': 'publication_arrow_up' });
            arrow_up.innerHTML = "<span>&#8593;</span>"; // Code for arrow up
            dojo.connect(arrow_up, 'onclick', this, 'publicationClicForSwap');
            arrow_down = dojo.create('button', { 'id': 'publication_arrow_down' });
            arrow_down.innerHTML = "<span>&#8595;</span>"; // Code for arrow down
            dojo.connect(arrow_down, 'onclick', this, 'publicationClicForSwap');
        }
        dojo.place(arrow_up, HTML_id);
        dojo.place(arrow_down, HTML_id);
    }

    publicationClicForSwap(event: any) {
        let arrow = event.currentTarget;
        let delta = arrow == $('publication_arrow_up') ? 1 : -1; // Change of position requested
        let HTML_id = dojo.getAttr(arrow.parentNode, 'id');
        let card_id = this.getCardIdFromHTMLId(HTML_id);
        let color = this.cards[card_id].color;

        // Search position in zone
        let zone = this.zone["board"][this.player_id][color];
        let items = zone.items;
        let position = -1;
        for (let p = 0; p < items.length; p++) {
            if (zone.items[p].id == HTML_id) {
                position = p;
                break;
            }
        }
        if (position == 0 && delta == -1 || position == items.length - 1 && delta == 1) {
            return; // The card is already on max position
        }

        if (this.publication_permutations_done!.length == 0) { // First change
            // Add cancel button
            let cancel = dojo.create('a', { 'id': 'publication_cancel', 'class': 'bgabutton bgabutton_red' });
            cancel.innerHTML = _("Cancel");
            dojo.place(cancel, $('splay_indicator_' + this.player_id + '_' + color), 'after')
            dojo.connect(cancel, 'onclick', this, 'publicationClicForUndoingSwaps');

            // Add done button
            let done = dojo.create('a', { 'id': 'publication_done', 'class': 'bgabutton bgabutton_blue' });
            done.innerHTML = _("Done");
            dojo.place(done, cancel, 'after')
            dojo.connect(done, 'onclick', this, 'action_publicationClicForRearrange');

            // Add another done button to the action bar
            this.addActionButton('publication_done_action_bar', _("Done"), "action_publicationClicForRearrange");

            // Deactivate click events for other colors
            let other_colors = [0, 1, 2, 3, 4];
            other_colors.splice(color, 1);
            let cards = this.selectCardsOnMyBoardOfColors(other_colors);
            cards.removeClass("clickable");
            cards.removeClass("mid_dogma");
            this.off(cards, 'onclick');

            // Mark info
            this.publication_permuted_zone = zone;
            this.publication_original_items = items.slice();
        }

        // Mark info
        this.publication_permutations_done!.push({ 'position': position, 'delta': delta });

        // Swap positions
        this.publicationSwap(this.player_id, zone, position, delta)

        let no_change = true;
        for (let p = 0; p < items.length; p++) {
            if (items[p] != this.publication_original_items![p]) {
                no_change = false;
            }
        }

        if (no_change) { // The permutation cycled to the initial situation
            // Prevent user to validate this
            this.publicationResetInterface(/*keep_arrows=*/ true);
        }
    }

    publicationClicForUndoingSwaps() {
        // Undo publicationSwaps
        if (this.publication_permutations_done != null) {
            for (let i = this.publication_permutations_done.length - 1; i >= 0; i--) {
                let permutation = this.publication_permutations_done[i]
                this.publicationSwap(this.player_id, this.publication_permuted_zone!, permutation.position, permutation.delta); // Re-appliying a permutation cancels it
            }
        }

        // Reset interface
        this.publicationResetInterface();
    }

    publicationResetInterface(keep_arrows = false) {
        if (!keep_arrows) {
            dojo.destroy('publication_arrow_up');
            dojo.destroy('publication_arrow_down');
        }
        dojo.destroy('publication_cancel');
        dojo.destroy('publication_done');
        dojo.destroy('publication_done_action_bar');

        let selectable_cards = this.selectAllCardsOnMyBoard();
        selectable_cards.addClass("clickable");
        selectable_cards.addClass("mid_dogma");
        this.on(selectable_cards, 'onclick', 'publicationClicForMove');

        this.publication_permuted_zone = null;
        this.publication_permutations_done = [];
    }

    publicationSwap(player_id: number, zone: Zone, position: number, delta: number) {
        let item = zone.items[position];
        let other_item = zone.items[position + delta];
        item.weight += delta;
        other_item.weight -= delta;

        dojo.style(item.id, 'z-index', item.weight)
        dojo.style(other_item.id, 'z-index', other_item.weight)

        zone.items[position + delta] = item;
        zone.items[position] = other_item;
        let splay_direction = Number(zone.splay_direction);

        // Change ressource if the card on top is involved
        if (position == zone.items.length - 1 || position + delta == zone.items.length - 1) {
            let up = delta == 1;
            let old_top_item = up ? other_item : item;
            let new_top_item = up ? item : other_item;
            let old_top_card = this.cards[this.getCardIdFromHTMLId(old_top_item.id)];
            let new_top_card = this.cards[this.getCardIdFromHTMLId(new_top_item.id)];

            let icon_counts = new Map<number, number>();
            for (let icon = 1; icon <= 7; icon++) {
                icon_counts.set(icon, this.counter["resource_count"][player_id][icon].getValue());
            }
            this.decrementMap(icon_counts, getHiddenIconsWhenSplayed(old_top_card, splay_direction));
            this.incrementMap(icon_counts, getHiddenIconsWhenSplayed(new_top_card, splay_direction));
            for (let icon = 1; icon <= 7; icon++) {
                this.counter["resource_count"][player_id][icon].setValue(icon_counts.get(icon));
            }
        }
        zone.updateDisplay();
    }

    action_chooseSpecialAchievement(event: any) {
        if (!this.checkAction('choose')) {
            return;
        }
        this.click_close_special_achievement_selection_window();
        this.deactivateClickEvents();

        let card_id = dojo.getAttr(event.currentTarget, 'card_id');
        let self = this;
        this.performServerAction("chooseSpecialOption", {
                choice: card_id,
            }, (isError) => { if (isError) self.resurrectClickEvents(true); });
    }

    decrementMap(map: Map<number, number>, keys: number[]) {
        keys.forEach(key => {
            map.set(key, (map.get(key) ?? 0) - 1);
        });
    }

    incrementMap(map: Map<number, number>, keys: number[]) {
        keys.forEach(key => {
            map.set(key, (map.get(key) ?? 0) + 1);
        });
    }

    click_display_forecast_window() {
        this.my_forecast_verso_window!.show();
    }

    click_close_forecast_window() {
        // A previous BGA pop-in fade-out can hide the forecast dialog again
        // after the next game state has opened it for card selection.
        const wrappedDialog = (this.my_forecast_verso_window as any).thisDlg;
        if (wrappedDialog) {
            wrappedDialog.hide(false);
        } else {
            this.my_forecast_verso_window!.hide();
        }
    }

    click_display_score_window() {
        this.my_score_verso_window!.show();
    }

    click_close_score_window() {
        // BGA wraps dijit.Dialog in popindialog. Its animated hide can finish after
        // selectionMove opens this window (for example Translation), hiding it again.
        // Close the wrapper immediately; native dijit handles interrupted fades itself.
        const wrappedDialog = (this.my_score_verso_window as any).thisDlg;
        if (wrappedDialog) {
            wrappedDialog.hide(false);
        } else {
            this.my_score_verso_window!.hide();
        }
    }

    toggle_displayMode() {
        // Indicate the change of display mode
        this.display_mode = !this.display_mode;

        let button_text = this.display_mode ? this.text_for_expanded_mode : this.text_for_compact_mode;
        let arrows = this.display_mode ? this.arrows_for_expanded_mode : this.arrows_for_compact_mode;

        let inside_button = this.format_string_recursive("${arrows} ${button_text}", { 'arrows': arrows, 'button_text': button_text, 'i18n': ['button_text'] });

        $('change_display_mode_button').innerHTML = inside_button;

        // Update the display of the stacks
        for (let player_id in this.players) {
            for (let color = 0; color < 5; color++) {
                let zone = this.zone["board"][player_id][color];
                this.refreshSplay(zone, zone.splay_direction);
            }
        }

        if (!this.isReadOnly()) {
            // Inform the server of this change to make it by default if the player refreshes the page
            this.performServerAction("updateDisplayMode", {
                    display_mode: this.display_mode
                }, undefined, false);
        }
    }

    toggle_view() {
        // Indicate the change of view
        this.view_full = !this.view_full;

        let button_text = this.view_full ? this.text_for_view_full : this.text_for_view_normal;

        let inside_button = this.format_string_recursive("${button_text}", { 'button_text': button_text, 'i18n': ['button_text'] });

        $('change_view_full_button').innerHTML = inside_button;

        // Update the display of the stacks
        for (let player_id in this.players) {
            for (let color = 0; color < 5; color++) {
                let zone = this.zone["board"][player_id][color];
                this.refreshSplay(zone, zone.splay_direction);
            }
        }

        if (!this.isReadOnly()) {
            // Inform the server of this change to make it by default if the player refreshes the page
            this.performServerAction("updateViewFull", {
                    view_full: this.view_full
                }, undefined, false);
        }
    }

    click_open_special_achievement_browsing_window() {
        this.click_open_card_browsing_window();
        this.click_browse_special_achievements();
    }

    click_open_junk_browsing_window() {
        this.click_open_card_browsing_window();
        this.click_browse_junk();
    }

    click_open_card_browsing_window() {
        this.card_browsing_window!.show();
    }

    click_close_card_browsing_window() {
        this.card_browsing_window!.hide();
    }

    click_browse_cards(event: any) {
        let id = dojo.getAttr(event.currentTarget, 'id');

        dojo.byId('browse_cards_buttons_row_2').style.display = 'block';

        if (id.startsWith('browse_cards_type_')) {
            dojo.query('#browse_cards_buttons_row_1 > .browse_cards_button').removeClass('selected');
            dojo.query(`#${id}`).addClass('selected');
            if (this.gamedatas.relics_enabled) {
                dojo.byId('browse_relics').style.display = (id == 'browse_cards_type_1') ? 'inline-block' : 'none';
            }
            if (dojo.query('#browse_cards_buttons_row_2 > .browse_cards_button.selected').length == 0) {
                dojo.query('#browse_cards_age_1').addClass('selected');
            }
        } else {
            dojo.query('#browse_cards_buttons_row_2 > .browse_cards_button').removeClass('selected');
            dojo.query(`#${id}`).addClass('selected');
        }

        dojo.byId('browse_card_summaries').style.display = 'block';
        dojo.byId('junk').style.display = 'none';
        dojo.query('#special_achievement_summaries').addClass('heightless');

        let node = dojo.query('#browse_card_summaries')[0];
        node.innerHTML = '';

        // Special case for relics
        if (dojo.query(`#browse_relics.selected`).length > 0) {
            for (let i = 215; i <= 219; i++) {
                if (this.canShowCardTooltip(i)) {
                    node.innerHTML += this.createCardForCardBrowser(i);
                }
            }
            // NOTE: For some reason the tooltips get removed when we add more HTML to the node, so we need to use a
            // separate loop to add them.
            for (let i = 215; i <= 219; i++) {
                if (this.canShowCardTooltip(i)) {
                    this.addCustomTooltip(`browse_card_id_${i}`, this.getTooltipForCard(i), "");
                }
            }
            return;
        }

        // Figure out which set is selected
        let type = 0;
        for (let i = 0; i <= 5; i++) {
            if (dojo.query(`#browse_cards_type_${i}.selected`).length > 0) {
                type = i;
            }
        }

        // Figure out which age is selected
        let age = 1;
        for (let i = 1; i <= 11; i++) {
            if (dojo.query(`#browse_cards_age_${i}.selected`).length > 0) {
                age = i;
            }
        }

        // Determine range of cards to render
        let min_id: number;
        let max_id: number;
        if (type == 5) {
            min_id = 475 + age * 10;
            max_id = min_id + 9;
            if (age == 1) {
                min_id -= 5;
            }
        } else if (age == 11) {
            min_id = 440 + type * 10;
            max_id = min_id + 9;
        } else {
            min_id = type * 110 + age * 10 - 5;
            max_id = min_id + 9;
            if (age == 1) {
                min_id -= 5;
            }
        }

        // Special case for relics
        if (dojo.query(`#browse_relics.selected`).length > 0) {
            min_id = 215;
            max_id = 219;
        }

        // Add cards to popup
        for (let i = min_id; i <= max_id; i++) {
            // TODO(4E): Implement Martian Internet, Hitchhiking, and Teleprompter later.
            if (i != 451 && i != 560 && i != 570) {
                node.innerHTML += this.createCardForCardBrowser(i);
            }
        }

        // NOTE: For some reason the tooltips get removed when we add more HTML to the node, so we need to use a
        // separate loop to add them.
        for (let i = min_id; i <= max_id; i++) {
            // TODO(4E): Implement Martian Internet, Hitchhiking, and Teleprompter later.
            if (i != 451 && i != 560 && i != 570) {
                this.addCustomTooltip(`browse_card_id_${i}`, this.getTooltipForCard(i), "");
            }
        }
    }

    click_browse_special_achievements() {
        dojo.query('.browse_cards_button').removeClass('selected');
        dojo.query('#browse_special_achievements').addClass('selected');
        dojo.byId('browse_cards_buttons_row_2').style.display = 'none';
        dojo.byId('browse_card_summaries').style.display = 'none';
        dojo.byId('junk').style.display = 'none';
        dojo.query('#special_achievement_summaries').removeClass('heightless');
    }

    click_browse_junk() {
        dojo.query('.browse_cards_button').removeClass('selected');
        dojo.query('#browse_junk').addClass('selected');
        dojo.byId('browse_cards_buttons_row_2').style.display = 'none';
        dojo.byId('junk').style.display = 'block';
        dojo.byId('browse_card_summaries').style.display = 'none';
        dojo.query('#special_achievement_summaries').addClass('heightless');
        const self = this;
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                self.refreshJunkZoneLayout();
            });
        });
    }

    ///////////////////////////////////////////////////
    //// Reaction to cometD notifications

    /*
        setupNotifications:
        
        In this method, you associate each of your game notifications with your local method to handle it.
        
        Note: game notification names correspond to "notifyAllPlayers" and "notifyPlayer" calls in
                your innovation.game.php file.
    
    */
    setupNotifications() {
        let reasonnable_delay = 1000;

        dojo.subscribe('transferedCard', this, "notif_transferedCard");
        this.notifqueue.setSynchronous('transferedCard', reasonnable_delay);   // Wait X milliseconds after executing the transferedCard handler
        dojo.subscribe('transferedCardNoDelay', this, "notif_transferedCard");

        dojo.subscribe('logWithCardTooltips', this, "notif_logWithCardTooltips");  // This kind of notification does not need any delay

        dojo.subscribe('splayedPile', this, "notif_splayedPile")
        this.notifqueue.setSynchronous('splayedPile', reasonnable_delay);   // Wait X milliseconds after executing the splayedPile handler

        dojo.subscribe('rearrangedPile', this, "notif_rearrangedPile");  // This kind of notification does not need any delay

        dojo.subscribe('removedPlayer', this, "notif_removedPlayer");  // This kind of notification does not need any delay

        dojo.subscribe('updateResourcesForArtifactOnDisplay', this, "notif_updateResourcesForArtifactOnDisplay");  // This kind of notification does not need any delay
        dojo.subscribe('resetMonumentCounters', this, "notif_resetMonumentCounters");  // This kind of notification does not need any delay
        dojo.subscribe('endOfGame', this, "notif_endOfGame");  // This kind of notification does not need any delay

        dojo.subscribe('log', this, "notif_log"); // This kind of notification does not change anything but log on the interface, no delay

        if (this.isSpectator) {
            dojo.subscribe('transferedCard_spectator', this, "notif_transferedCard_spectator");
            this.notifqueue.setSynchronous('transferedCard_spectator', reasonnable_delay);   // Wait X milliseconds after executing the handler
            dojo.subscribe('transferedCardNoDelay_spectator', this, "notif_transferedCard_spectator");

            dojo.subscribe('logWithCardTooltips_spectator', this, "notif_logWithCardTooltips_spectator");  // This kind of notification does not need any delay

            dojo.subscribe('splayedPile_spectator', this, "notif_splayedPile_spectator");
            this.notifqueue.setSynchronous('splayedPile_spectator', reasonnable_delay);   // Wait X milliseconds after executing the handler

            dojo.subscribe('rearrangedPile_spectator', this, "notif_rearrangedPile_spectator"); // This kind of notification does not need any delay

            dojo.subscribe('removedPlayer_spectator', this, "notif_removedPlayer_spectator");  // This kind of notification does not need any delay

            dojo.subscribe('updateResourcesForArtifactOnDisplay_spectator', this, "notif_updateResourcesForArtifactOnDisplay_spectator");  // This kind of notification does not need any delay
            dojo.subscribe('resetMonumentCounters_spectator', this, "notif_resetMonumentCounters_spectator");  // This kind of notification does not need any delay
            dojo.subscribe('endOfGame_spectator', this, "notif_endOfGame_spectator");  // This kind of notification does not need any delay

            dojo.subscribe('log_spectator', this, "notif_log_spectator"); // This kind of notification does not change anything but log on the interface, no delay
        };
    }

    notif_transferedCard(notif: any) {
        let card = notif.args;

        if (parseInt(card.is_relic) == 1) {
            card.id = 212 + parseInt(card.age);
        }

        // Special code for my forecast management
        if (card.location_from == "forecast" && card.owner_from == this.player_id) {
            // Remove the card from my forecast personal window
            // NOTE: The button to look at the player's forecast is broken in archive mode.
            if (!g_archive_mode) {
                this.removeFromZone(this.zone["my_forecast_verso"], card.id, true, card.age, card.type, card.is_relic);
            }
        }

        // Special code for my score management
        if (card.location_from == "score" && card.owner_from == this.player_id) {
            // Remove the card from my score personal window
            // NOTE: The button to look at the player's score pile is broken in archive mode.
            if (!g_archive_mode) {
                this.removeFromZone(this.zone["my_score_verso"], card.id, true, card.age, card.type, card.is_relic);
            }
        }

        // The zones are undefined if the location is "removed" since there isn't actually a spot for it onscreen
        let zone_from = this.getZone(card.location_from, card.owner_from, card.type, card.age, card.color);
        let zone_to = this.getZone(card.location_to, card.owner_to, card.type, card.age, card.color);

        let is_fountain_or_flag = isFountain(card.id) || isFlag(card.id);
        let is_museum = isMuseum(card.id);
        let visible_from = is_fountain_or_flag || is_museum || zone_from && this.getCardTypeInZone(zone_from.HTML_class) == "card" || card.age === null; // Special achievements are considered visible too
        let visible_to = is_fountain_or_flag || is_museum || zone_to && this.getCardTypeInZone(zone_to.HTML_class) == "card" || card.age === null; // Special achievements are considered visible too

        let id_from: number;
        let id_to: number | null;
        if (visible_from) {
            id_from = card.id;
            if (visible_to) {
                id_to = id_from;
            } else {
                id_to = null; // A new ID must be created for this card since it's being flipped face down
            }
        } else {
            if (card.location_from == "removed") {
                id_from = card.id;
            } else {
                id_from = this.getCardIdFromPosition(zone_from, card.position_from, card.age, card.type, card.is_relic)!;
            }
            if (visible_to) {
                id_to = card.id;
            } else {
                id_to = id_from;
            }
        }

        // If this is a special achievement, marked it as unclaimed (if it is not, then this does nothing)
        dojo.query('#special_achievement_summary_' + id_to).removeClass('unclaimed');

        // Update BGA score if needed
        if (card.owner_from != 0 && card.location_from == 'achievements') {
            // Decrement player BGA score (all the team in team game)
            let player_team = this.players[card.owner_from].player_team;
            for (let player_id in this.players) {
                if (this.players[player_id].player_team == player_team) {
                    this.bga.playerPanels.getScoreCounter(player_id).incValue(-1);
                }
            }
        }
        if (card.owner_to != 0 && card.location_to == 'achievements') {
            // Increment player BGA score (all the team in team game)
            let player_team = this.players[card.owner_to].player_team;
            for (let player_id in this.players) {
                if (this.players[player_id].player_team == player_team) {
                    this.bga.playerPanels.getScoreCounter(player_id).incValue(1);
                }
            }
        }

        // Update counters for score and ressource if needed

        // 1 player involved
        if (card.new_score !== undefined) {
            this.counter["score"][card.player_id].setValue(card.new_score);
        }
        if (card.new_ressource_counts !== undefined) {
            for (let icon = 1; icon <= 7; icon++) {
                this.counter["resource_count"][card.player_id][icon].setValue(card.new_ressource_counts[icon]);
            }
        }
        if (card.new_max_age_on_board !== undefined) {
            this.counter["max_age_on_board"][card.player_id].setValue(card.new_max_age_on_board);
        }
        // 2 players involved
        if (card.new_score_from !== undefined) {
            this.counter["score"][card.owner_from].setValue(card.new_score_from);
        }
        if (card.new_score_to !== undefined) {
            this.counter["score"][card.owner_to].setValue(card.new_score_to);
        }
        if (card.new_ressource_counts_from !== undefined) {
            for (let icon = 1; icon <= 7; icon++) {
                this.counter["resource_count"][card.owner_from][icon].setValue(card.new_ressource_counts_from[icon]);
            }
        }
        if (card.new_ressource_counts_to !== undefined) {
            for (let icon = 1; icon <= 7; icon++) {
                this.counter["resource_count"][card.owner_to][icon].setValue(card.new_ressource_counts_to[icon]);
            }
        }
        if (card.new_max_age_on_board_from !== undefined) {
            this.counter["max_age_on_board"][card.owner_from].setValue(card.new_max_age_on_board_from);
        }
        if (card.new_max_age_on_board_to !== undefined) {
            this.counter["max_age_on_board"][card.owner_to].setValue(card.new_max_age_on_board_to);
        }
        if (card.monument_counters !== undefined && card.monument_counters[this.player_id] !== undefined) {
            this.number_of_tucked_cards = card.monument_counters[this.player_id].number_of_tucked_cards;
            this.number_of_scored_cards = card.monument_counters[this.player_id].number_of_scored_cards;
        }

        if (card.location_to === 'removed') {
            this.removeFromZone(zone_from, id_from, true, card.age, card.type, card.is_relic);
        } else if (is_fountain_or_flag && card.owner_from == 0) {
            // Make the card appear that it is coming from the card with the fountain/flag icon
            let pile = this.zone["board"][card.owner_to][card.color].items;
            let top_card = pile[pile.length - 1];
            let center_of_top_card = dojo.query(`#${top_card.id} > .card_title`)[0];
            this.createAndAddToZone(zone_to, null, null, card.type, card.is_relic, card.id, center_of_top_card.id, card);
        } else if (is_fountain_or_flag && card.owner_to == 0) {
            this.removeFromZone(zone_from, id_from, true, card.age, card.type, card.is_relic);
        } else if (card.age === null && (card.location_from === 'junk' || card.location_to === 'junk')) {
            if (zone_from.HTML_class === zone_to.HTML_class) {
                this.addToZone(zone_to, id_to, card.position_to, card.age, card.type, card.is_relic);
                this.removeFromZone(zone_from, id_from, false, card.age, card.type, card.is_relic);
            } else {
                this.createAndAddToZone(zone_to, card.position_to, card.age, card.type, card.is_relic, id_to, this.getCardHTMLId(id_from, card.age, card.type, card.is_relic, zone_from.HTML_class), null);
                this.removeFromZone(zone_from, id_from, true, card.age, card.type, card.is_relic);
            }
        } else {
            this.moveBetweenZones(zone_from, zone_to, id_from, id_to, card);
        }

        // Special code for my forecast management
        if (card.location_to == "forecast" && card.owner_to == this.player_id) {
            // Add the card to my forecast personal window
            // NOTE: The button to look at the player's forecast is broken in archive mode.
            if (!g_archive_mode) {
                this.createAndAddToZone(this.zone["my_forecast_verso"], card.position_to, card.age, card.type, card.is_relic, card.id, dojo.body(), card);
            }
            visible_to = true;
        }

        // Special code for my score management
        if (card.location_to == "score" && card.owner_to == this.player_id) {
            // Add the card to my score personal window
            // NOTE: The button to look at the player's score pile is broken in archive mode.
            if (!g_archive_mode) {
                this.createAndAddToZone(this.zone["my_score_verso"], card.position_to, card.age, card.type, card.is_relic, card.id, dojo.body(), card);
            }
            visible_to = true;
        }

        if (this.gamedatas.fourth_edition && (card.location_from === 'forecast' || card.location_to === 'forecast')) {
            this.refreshForecastCounts();
        }
        if (card.location_from === 'achievements' || card.location_to === 'achievements') {
            this.refreshAchievementsCounts();
        }
        if (card.location_from === 'safe' || card.location_to === 'safe') {
            this.refreshSafeCounts();
        }

        // Add tooltip to card
        if ((visible_to || card.is_relic) && this.canShowCardTooltip(card.id)) {
            card.owner = card.owner_to;
            card['location'] = card.location_to;
            card.position = card.position_to;
            card.splay_direction = card.splay_direction_to;
            this.addTooltipForCard(card);
        } else if (card.location_to == 'achievements' && card.age !== null) {
            let HTML_id = this.getCardHTMLId(card.id, card.age, card.type, card.is_relic, zone_from.HTML_class);
            this.removeTooltip(HTML_id);
            card.owner = card.owner_to;
            card['location'] = card.location_to;
            card.position = card.position_to;
        } else if (card.location_to == 'achievements' && card.age === null) {
            card.owner = card.owner_to;
            card['location'] = card.location_to;
            card.position = card.position_to;
            this.addTooltipForCard(card);
        }

        // Add tooltip to game log
        if (this.canShowCardTooltip(card.id)) {
            this.addCustomTooltipToClass("card_id_" + card.id, this.getTooltipForCard(card.id), "");
        }

        // Update special achievements overview with progression towards each achievement
        this.refreshSpecialAchievementProgression();
    }

    notif_logWithCardTooltips(notif: any) {
        // Add tooltips to game log
        for (let i = 0; i < notif.args.card_ids.length; i++) {
            let card_id = notif.args.card_ids[i];
            if (this.canShowCardTooltip(card_id)) {
                this.addCustomTooltipToClass("card_id_" + card_id, this.getTooltipForCard(card_id), "");
            }
        }
    }

    notif_splayedPile(notif: any) {
        let player_id = notif.args.player_id;
        let color = notif.args.color;
        let splay_direction = Number(notif.args.splay_direction);
        let splay_direction_in_clear = notif.args.splay_direction_in_clear;
        let forced_unsplay = notif.args.forced_unsplay;
        let new_score = notif.args.new_score;

        // Change the splay mode of the matching zone on board
        this.refreshSplay(this.zone["board"][player_id][color], splay_direction);

        // Update the splay indicator
        let splay_indicator = 'splay_indicator_' + player_id + '_' + color;
        for (let direction = 0; direction <= 4; direction++) {
            if (direction == splay_direction) {
                dojo.addClass(splay_indicator, 'splay_' + direction);
            } else {
                dojo.removeClass(splay_indicator, 'splay_' + direction);
            }
        }

        // Update the tooltip text if needed
        this.removeTooltip('splay_' + player_id + '_' + color);
        if (splay_direction > 0) {
            this.addCustomTooltip('splay_indicator_' + player_id + '_' + color, dojo.string.substitute(_('This stack is splayed ${direction}.'), { 'direction': '<b>' + _(splay_direction_in_clear) + '</b>' }), '')
        }

        // Update the score for that player
        if (new_score !== undefined) {
            this.counter["score"][player_id].setValue(new_score);
        }

        // Update the ressource counts for that player
        if (splay_direction > 0 || forced_unsplay) {
            for (let icon = 1; icon <= 7; icon++) {
                this.counter["resource_count"][player_id][icon].setValue(notif.args.new_ressource_counts[icon]);
            }
        }

        // Add or remove the button for splay mode based on still splayed colors
        if (splay_direction == 0) {
            this.number_of_splayed_piles--;
            if (this.number_of_splayed_piles == 0) { // Now there is no more color splayed for any player
                this.disableButtonForSplayMode();
            }
        } else {
            this.number_of_splayed_piles++;
            if (this.number_of_splayed_piles == 1) { // Now there is one color splayed for one player
                this.enableButtonForSplayMode();
            }
        }

        // Splays often cause the forecast and safe limit to change
        if (this.gamedatas.echoes_expansion_enabled && this.gamedatas.fourth_edition) {
            this.refreshForecastCounts();
        }
        if (this.gamedatas.unseen_expansion_enabled) {
            this.refreshSafeCounts();
        }

        // Update special achievements overview with progression towards each achievement
        this.refreshSpecialAchievementProgression();
    }

    notif_rearrangedPile(notif: any) {
        let player_id = notif.args.player_id;
        this.counter["max_age_on_board"][player_id].setValue(notif.args.new_max_age_on_board);

        // Apply the permutations if either an opponent rearranged their stack or the game is being
        // replayed (which eliminates a bug where Publications doesn't rearrange cards during replays)
        if (this.player_id != player_id || this.isInReplayMode()) {

            let rearrangement = notif.args.rearrangement;
            let color = rearrangement.color;
            let permutations_done = rearrangement.permutations_done;
            let permuted_zone = this.zone["board"][player_id][color];

            for (let i = 0; i < permutations_done.length; i++) {
                let permutation = permutations_done[i];
                this.publicationSwap(player_id, permuted_zone, permutation.position, permutation.delta);
            }
        }

        // Update special achievements overview with progression towards each achievement
        this.refreshSpecialAchievementProgression();
    }

    notif_removedPlayer(notif: any) {
        let player_id = notif.args.player_to_remove;
        dojo.byId('player_' + player_id).style.display = 'none';
    }

    notif_updateResourcesForArtifactOnDisplay(notif: any) {
        this.updateResourcesForArtifactOnDisplay(notif.args.player_id, notif.args.resource_icon, notif.args.resource_count_delta);
    }

    updateResourcesForArtifactOnDisplay(player_id: number, resource_icon: number, resource_count_delta: number) {
        if (resource_count_delta != 0) {
            let previous_value = this.counter["resource_count"][player_id][resource_icon].getValue();
            this.counter["resource_count"][player_id][resource_icon].setValue(previous_value + resource_count_delta);
        }

        // If icon count is increasing, then this is the start of the free action
        if (resource_count_delta > 0) {
            for (let icon = 1; icon <= 7; icon++) {
                let opacity = icon == resource_icon ? 1 : 0.5;
                dojo.query(".player_info .ressource_" + icon).style("opacity", opacity);
            }

            // If icon count is decreasing, then this is the end of the free action
        } else {
            for (let icon = 1; icon <= 7; icon++) {
                dojo.query(".player_info .ressource_" + icon).style("opacity", 1);
            }
        }
    }

    notif_resetMonumentCounters(notif: any) {
        this.number_of_scored_cards = 0;
        this.number_of_tucked_cards = 0;
        this.refreshSpecialAchievementProgression();
    }

    notif_endOfGame(notif: any) {
        if (notif.args.end_of_game_type != 'achievements') {
            dojo.query(`.achievements_to_win`).forEach(function (node: any) {
                node.style.display = 'none';
            });
        }
    }

    notif_log(notif: any) {
        // No change on the interface
        return;
    }

    /*
        * This special notification is the only one spectators can subscribe to.
        * They redirect to normal notification adressed to players which are not involved by the current action.
        * 
        */

    notif_transferedCard_spectator(notif: any) {
        // Put the message for the spectator in log
        this.log_for_spectator(notif);

        // Call normal notif
        this.notif_transferedCard(notif);
    }

    notif_logWithCardTooltips_spectator(notif: any) {
        // Put the message for the spectator in log
        this.log_for_spectator(notif);

        // Call normal notif
        this.notif_logWithCardTooltips(notif);
    }

    notif_splayedPile_spectator(notif: any) {
        // Put the message for the spectator in log
        this.log_for_spectator(notif);

        // Call normal notif
        this.notif_splayedPile(notif);
    }

    notif_rearrangedPile_spectator(notif: any) {
        // Put the message for the spectator in log
        this.log_for_spectator(notif);

        // Call normal notif
        this.notif_rearrangedPile(notif);
    }

    notif_removedPlayer_spectator(notif: any) {
        // Put the message for the spectator in log
        this.log_for_spectator(notif);

        // Call normal notif
        this.notif_removedPlayer(notif);
    }

    notif_updateResourcesForArtifactOnDisplay_spectator(notif: any) {
        // Put the message for the spectator in log
        this.log_for_spectator(notif);

        // Call normal notif
        this.notif_updateResourcesForArtifactOnDisplay(notif);
    }

    notif_resetMonumentCounters_spectator(notif: any) {
        // Put the message for the spectator in log
        this.log_for_spectator(notif);

        // Call normal notif
        this.notif_resetMonumentCounters(notif);
    }

    notif_endOfGame_spectator(notif: any) {
        // Put the message for the spectator in log
        this.log_for_spectator(notif);

        // Call normal notif
        this.notif_endOfGame(notif);
    }

    notif_log_spectator(notif: any) {
        // Put the message for the spectator in log
        this.log_for_spectator(notif);

        // Call normal notif
        this.notif_log(notif);
    }

    log_for_spectator(notif: any) {
        notif.args = this.notifqueue.playerNameFilterGame(notif.args);
        notif.args.log = this.format_string_recursive(notif.args.log, notif.args); // Enable translation
        let log = "<div class='log' style='height: auto; display: block; color: rgb(0, 0, 0);'><div class='roundedbox'>" + notif.args.log + "</div></div>"
        dojo.place(log, $('logs'), 'first');
    }

    /* This enable to inject translatable styled things to logs or action bar */
    /* @Override */
    public format_string_recursive(log: string, args: any) {
        try {
            if (log && args && !args.processed) {
                args.processed = true;

                if (!this.isSpectator) {
                    args.You = this.getColoredText(_('You')); // will replace ${You} with colored version
                    args.you = this.getColoredText(_('you')); // will replace ${you} with colored version
                    args.Your = this.getColoredText(_('Your')); // will replace ${Your} with colored version
                    args.your = this.getColoredText(_('your')); // will replace ${your} with colored version
                    args.player_name_as_you = this.getColoredText(_('You'));
                }

                if (typeof args.card_name == 'string') {
                    args.card_name = this.getCardChain(args);
                }
                if (this.player_id == args.opponent_id && args.message_for_opponent) { // Is that player the opponent?
                    args.message_for_others = args.message_for_opponent;
                }
            }
        } catch (e) {
            console.error(log, args, "Exception thrown", e.stack);
        }
        return this.inherited(arguments);
    }

    /* Implementation of proper colored You with background in case of white or light colors  */

    getColoredText(translatable_text: string, player_id = this.player_id) {
        let color = this.gamedatas.players[player_id].color;
        return "<span style='font-weight:bold;color:#" + color + "'>" + translatable_text + "</span>";
    }

    getCardChain(args: any) {
        let cards: string[] = [];
        let i = 0;
        while (true) {
            if (typeof args['card_' + i] != 'string') {
                break;
            }
            cards.push(this.getColoredText(_(args['card_' + i]), args['ref_player_' + i]));
            i++;
        }
        let arrow = '&rarr;';
        return cards.join(arrow);
    }

    canShowCardTooltip(card_id?: number) {
        if (card_id == undefined) {
            return false;
        }
        if (isFlag(card_id) || isFountain(card_id)) {
            return true;
        }
        return this.cards[card_id].age !== null &&
            (card_id != 215 || this.gamedatas.cities_expansion_enabled) &&
            (card_id != 218 || this.gamedatas.figures_expansion_enabled) &&
            (card_id != 219 || this.gamedatas.echoes_expansion_enabled);
    }

    // Returns true if the current player is a spectator or if the game is currently in replay mode
    isReadOnly(): boolean {
        return this.isSpectator || this.isInReplayMode();
    }

    // Returns true if the game is ongoing but the user clicked "replay from this move" in the log or the game is in archive mode after the game has ended
    isInReplayMode(): boolean {
        return typeof g_replayFrom != 'undefined' || g_archive_mode;
    }
}
