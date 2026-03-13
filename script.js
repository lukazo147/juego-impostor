window.onload = () => {
    const savedNames = localStorage.getItem("impostor_players");
    if (savedNames) {
        game.players = JSON.parse(savedNames);
    }
};

const categories = {
    cine: ["Avengers", "Titanic", "Shrek", "Batman", "Matrix", "Frozen", "Joker", "Avatar", "Harry Potter", "Inception"],
    vida: ["Navidad", "Escuela", "Trabajo", "Vacaciones", "Música", "Pizza", "Café", "Internet", "Teléfono", "Casa"],
    fauna: ["León", "Elefante", "Perro", "Tiburón", "Águila", "Delfín", "Panda", "Gato", "Serpiente", "Lobo"],
    deportes: ["Fútbol", "Tenis", "Boxeo", "Natación", "Basket", "Golf", "Rugby", "Ciclismo", "Surf", "Karate"],
    trabajos: ["Doctor", "Chef", "Policía", "Piloto", "Arquitecto", "Bombero", "Actor", "Programador", "Juez", "Astronauta"]
};

let game = {
    players: [],
    roles: [],
    alivePlayers: [],
    aliveRoles: [],
    votes: [],
    history: [],
    current: 0,
    votingIndex: 0,
    currentVote: null,
    round: 1,
    maxRounds: 3
};

let secretWord = "";
let numImpostorsGlobal = 0;

function showScreen(id) {
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
    document.getElementById(id).classList.add("active");
}

function goToSetup() { showScreen("setupScreen"); }

function createNameInputs() {
    const numPlayers = parseInt(document.getElementById("numPlayers").value);
    const numImpostors = parseInt(document.getElementById("numImpostors").value);
    const category = document.getElementById("category").value;

    if (!numPlayers || !numImpostors || !category) return alert("Completa todos los campos");
    if (numImpostors >= numPlayers - 1) return alert("Debe haber más civiles");

    numImpostorsGlobal = numImpostors;
    const container = document.getElementById("namesContainer");
    container.innerHTML = "";

    // Autocompletar con lo que haya en memoria
    const savedNames = JSON.parse(localStorage.getItem("impostor_players")) || [];

    for (let i = 0; i < numPlayers; i++) {
        const defaultValue = savedNames[i] || "";
        container.innerHTML += `<input type="text" id="player${i}" value="${defaultValue}" placeholder="Nombre jugador ${i + 1}">`;
    }
    showScreen("namesScreen");
}
function startGame(forcedCategory = null) {
    const category = forcedCategory || document.getElementById("category").value;
    
    // Si venimos de la pantalla de nombres, los guardamos
    if (!forcedCategory) {
        const inputs = document.querySelectorAll("#namesContainer input");
        game.players = [];
        for (let input of inputs) {
            if (!input.value.trim()) return alert("Faltan nombres");
            game.players.push(input.value.trim());
        }
        localStorage.setItem("impostor_players", JSON.stringify(game.players));
    }

    // Reiniciar estado del juego manteniendo jugadores
    game.roles = [];
    game.current = 0;
    game.history = [];
    game.round = 1;

    // Lógica de roles y palabra
    secretWord = categories[category][Math.floor(Math.random() * categories[category].length)];
    for (let i = 0; i < numImpostorsGlobal; i++) game.roles.push("IMPOSTOR");
    while (game.roles.length < game.players.length) game.roles.push("CIVIL");
    game.roles.sort(() => Math.random() - 0.5);

    game.alivePlayers = [...game.players];
    game.aliveRoles = [...game.roles];

    showScreen("revealScreen");
    updateTurn();
    renderNPCs();
}

function updateTurn() {
    document.getElementById("playerNameTitle").innerText = game.players[game.current];
    document.getElementById("roleDisplay").innerText = "Haz click abajo para ver tu rol";
    document.getElementById("viewRoleBtn").classList.remove("hidden");
    document.getElementById("nextBtn").classList.add("hidden");
}

function revealRole() {
    const roleDisplay = document.getElementById("roleDisplay");
    const isImpostor = game.roles[game.current] === "IMPOSTOR";

    if (isImpostor) {
        roleDisplay.innerHTML = `<span style="color: #ef4444; font-size: 20px;">🔪 ERES EL IMPOSTOR</span><br><small>No dejes que te descubran</small>`;
    } else {
        roleDisplay.innerHTML = `<span style="color: #22c55e; font-size: 20px;">🟢 ERES CIVIL</span><br>Palabra: <strong>${secretWord}</strong>`;
    }

    document.getElementById("viewRoleBtn").classList.add("hidden");
    document.getElementById("nextBtn").classList.remove("hidden");
}

function nextPlayer() {
    game.current++;
    if (game.current >= game.players.length) {
        document.getElementById("statusTitle").innerText = "¡TODO LISTO!";
        document.getElementById("statusSub").innerText = "Comiencen a discutir...";
        document.getElementById("roundBtn").innerText = "IR A VOTACIÓN";
        showScreen("startGameScreen");
    } else {
        updateTurn();
    }
}

function goToVoting() {
    game.votes = new Array(game.alivePlayers.length).fill(0);
    game.votingIndex = 0;
    game.currentVote = null;
    
    document.getElementById("confirmVoteBtn").classList.add("hidden");
    showScreen("votingScreen");
    updateVotingTurn();
}

function updateVotingTurn() {
    if (game.votingIndex >= game.alivePlayers.length) return showResults();

    document.getElementById("votingTurn").innerText = "Vota: " + game.alivePlayers[game.votingIndex];
    const container = document.getElementById("votingOptions");
    container.innerHTML = "";

    game.alivePlayers.forEach((player, i) => {
        if (i !== game.votingIndex) {
            container.innerHTML += `<button class="mainBtn" style="background: rgba(255,255,255,0.1); margin:0;" onclick="selectVote(${i})">${player}</button>`;
        }
    });
    document.getElementById("confirmVoteBtn").classList.add("hidden");
}

function selectVote(index) {
    game.currentVote = index;
    document.getElementById("confirmVoteBtn").classList.remove("hidden");
}

function nextVote() {
    game.votes[game.currentVote]++;
    game.votingIndex++;
    updateVotingTurn();
}

function showResults() {
    let maxVotes = Math.max(...game.votes);
    let eliminatedIndex = game.votes.indexOf(maxVotes);

    const eliminatedPlayer = game.alivePlayers[eliminatedIndex];
    const eliminatedRole = game.aliveRoles[eliminatedIndex];

    // --- LÓGICA DE EYECCIÓN ---
    const container = document.getElementById("npcContainer");
    container.innerHTML = ""; 
    
    const ejectedNpc = document.createElement("div");
    ejectedNpc.className = "npc-ejected";
    
    // ASIGNACIÓN CRUCIAL DE COLOR
    const color = getPlayerColor(eliminatedPlayer);
    ejectedNpc.style.backgroundColor = color; 
    
    ejectedNpc.innerHTML = `<span class="npc-name-ejected">${eliminatedPlayer}</span>`;
    container.appendChild(ejectedNpc);
    // --------------------------

    game.history.push({ name: eliminatedPlayer, role: eliminatedRole });
    game.alivePlayers.splice(eliminatedIndex, 1);
    game.aliveRoles.splice(eliminatedIndex, 1);

    const impostorsLeft = game.aliveRoles.filter(r => r === "IMPOSTOR").length;

    // Actualizamos textos de pantalla
    document.getElementById("statusTitle").innerText = "EYECTANDO A...";
    document.getElementById("statusSub").innerHTML = `
        <span style="color:${color}; font-size: 1.5em; font-weight: bold;">${eliminatedPlayer}</span><br>
        ${eliminatedRole === "IMPOSTOR" ? "Era el Impostor 🔪" : "No era el Impostor 👤"}<br>
        <small style="opacity:0.7">Quedan ${impostorsLeft} impostores</small>
    `;

    if (impostorsLeft === 0 || game.alivePlayers.length <= 2) {
        setTimeout(() => { showFinalScreen(); }, 4500);
        return;
    }

    game.round++;
    document.getElementById("roundBtn").innerText = "SIGUIENTE RONDA";
    
    // Mostramos la pantalla donde cae el NPC
    showScreen("startGameScreen");
}

function showFinalScreen() {
    const impostorsLeft = game.aliveRoles.filter(r => r === "IMPOSTOR").length;
    const winnerText = document.getElementById("winnerText");
    
    winnerText.innerText = impostorsLeft === 0 ? "🏆 CIVILES GANAN" : "💀 IMPOSTORES GANAN";
    winnerText.style.color = impostorsLeft === 0 ? "#22c55e" : "#ef4444";

    document.getElementById("finalHistory").innerHTML = "<strong>Bajas:</strong><br>" + 
        game.history.map(h => `${h.role === 'IMPOSTOR' ? '🔪' : '👤'} ${h.name} (${h.role})`).join("<br>");

    showScreen("finalScreen");
}

function playAgain() {
    // Reseteamos el objeto game pero mantenemos game.players
    game.roles = [];
    game.history = [];
    game.current = 0;
    game.round = 1;
    
    // Saltamos directo a la pantalla de configuración de partida
    // pero los nombres ya estarán en los inputs gracias a createNameInputs
    showScreen("setupScreen");
}

function quickStart() {
    if (game.players.length < 3) {
        return goToSetup(); 
    }
    // Si no hay categoría seleccionada (ej. primer inicio), vamos a setup
    const category = document.getElementById("category").value || "vida";
    startGame(category); 
}

function getPlayerColor(name) {
    const colors = [
        '#ef4444', // Rojo
        '#3b82f6', // Azul
        '#22c55e', // Verde
        '#eab308', // Amarillo
        '#a855f7', // Morado
        '#f97316', // Naranja
        '#ec4899', // Rosa
        '#06b6d4'  // Cian
    ];
    // Usamos el nombre para elegir siempre el mismo color para ese jugador
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
}

function renderNPCs() {
    const container = document.getElementById("npcContainer");
    container.innerHTML = "";
    
    game.players.forEach((name, i) => {
        const npc = document.createElement("div");
        npc.className = "npc";
        npc.id = `npc-${name.replace(/\s+/g, '')}`; // ID único sin espacios
        npc.style.backgroundColor = getPlayerColor(i);
        
        npc.innerHTML = `<span class="npc-name">${name}</span>`;
        container.appendChild(npc);
    });
}