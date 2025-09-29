let gameLoopId = null;
document.addEventListener("DOMContentLoaded", function() {
    // Basic Three.js setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer();
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5);
    directionalLight.position.set(0, 1, 0);
    scene.add(directionalLight);

    // Game variables
    let playerName, playerGender;
    let character;
    let checkpoints = 0;
    let timeLeft = 40;
    let distanceToTrain = 100;
    let trainArrived = false;
    // let gameLoopId = null; // Already declared globally
    let currentSceneIndex = 0;
    const userResponses = [];
    let gameEnded = false;
    let timerInterval;
    let moveForward = false;
    let currentChoiceIndex = 0;
    let characterLoaded = false;
    const createdScenes = {};

    const backgroundMusic = new Audio('music/ambience-suburban-metro-trains-in-stereo-175158.mp3');
    backgroundMusic.loop = true;
    backgroundMusic.volume = 0.5;

    // Scenes data

    const scenes = [
        {
            title: "Scene 1: The Hungry Child",
            description: "A child asks a vendor for leftover food on the platform; the vendor looks hesitant.",
            choices: [
                { text: "Buy something quickly and give it to the child", time: -4 },
                { text: "Feel bad but walk on", time: -2 },
                { text: "Walk away without looking", time: 0 },
                { text: "Wait to see if the vendor helps", time: -1 }
            ],
            timePressure: 40
        },
        {
            title: "Scene 2: The Mocked Student",
            description: "A young student is quietly displaying their artwork when a group starts mocking and laughing loudly.",
            choices: [
                { text: "Ask them to stop / stand near the student", time: -5 },
                { text: "Feel upset but keep walking", time: -2 },
                { text: "Glance and ignore", time: 0 },
                { text: "Wait, hoping someone intervenes", time: -1 }
            ],
            timePressure: 35
        },
        {
            title: "Scene 3: The Disoriented Man",
            description: "A blind man with a white cane appears disoriented, trying to find the exit stairs.",
            choices: [
                { text: "Speak up and gently guide him", time: -6 },
                { text: "Feel anxious but do nothing", time: -3 },
                { text: "Step aside silently", time: 0 },
                { text: "Wait for someone else to step in", time: -1 }
            ],
            timePressure: 30
        },
        {
            title: "Scene 4: The Collapsed Person",
            description: "A person collapses suddenly on the platform with a visible injury and no one reacts at first.",
            choices: [
                { text: "Approach and assist / alert security", time: -8 },
                { text: "Freeze, heart racing but do nothing", time: -3 },
                { text: "Move away and avoid the area", time: 0 },
                { text: "Look around waiting for others to step in", time: -1 }
            ],
            timePressure: 15
        },
        {
            title: "Scene 5: The Dropped Phone",
            description: "Someone drops their phone onto the metro tracks just as the train is pulling in.",
            choices: [
                { text: "Alert staff / help recover it", time: -5 },
                { text: "Watch helplessly from a distance", time: -2 },
                { text: "Keep walking toward the metro", time: 0 },
                { text: "Wait to see if someone else responds", time: -1 }
            ],
            timePressure: 10
        }
    ];


    // UI Elements
    const timerElement = document.getElementById('timer');
    const checkpointsElement = document.getElementById('checkpoints');
    const distanceElement = document.getElementById('distance');
    const characterSelectionModal = document.getElementById('character-selection');
    const sceneModal = document.getElementById('scene-modal');
    const sceneTitle = document.getElementById('scene-title');
    const sceneDescription = document.getElementById('scene-description');
    const choicesList = document.getElementById('choices');
    const nameInput = document.getElementById('name');
    const genderSelect = document.getElementById('gender');
    const startGameButton = document.getElementById('start-game');
    const musicToggle = document.getElementById('music-toggle');


    function startTimer() {
        timerInterval = setInterval(() => {
            timeLeft--;
            if (timeLeft <= 0) {
                clearInterval(timerInterval);
                endGame();
            }
        }, 1000);
    }

    const instructionsModal = document.getElementById('instructions-modal');
    const startGameFromInstructionsButton = document.getElementById('start-game-from-instructions');

    // Start Game
    startGameButton.addEventListener('click', () => {
        playerName = nameInput.value;
        playerGender = genderSelect.value;
        characterSelectionModal.style.display = 'none';
        instructionsModal.style.display = 'flex';
    });

    startGameFromInstructionsButton.addEventListener('click', () => {
        instructionsModal.style.display = 'none';
        loadCharacter();
        startTimer();
        backgroundMusic.play();
    });

    musicToggle.addEventListener('click', () => {
        if (backgroundMusic.paused) {
            backgroundMusic.play();
        } else {
            backgroundMusic.pause();
        }
    });

    // Train
    const trainGeometry = new THREE.BoxGeometry(10, 4, 5);
    const trainMaterial = new THREE.MeshStandardMaterial({ color: 0xffff00 });
    const train = new THREE.Mesh(trainGeometry, trainMaterial);
    train.position.set(-50, 2.5, 5.5);
    scene.add(train);

    // Second train (opposite direction)
    const train2 = new THREE.Mesh(trainGeometry, trainMaterial.clone());
    train2.position.set(50, 2.5, 6.5);
    scene.add(train2);

    // Train animation state
    let trainDirection = 1; // 1 = right, -1 = left
    let train2Direction = -1;
    let trainTimer = 0;
    let train2Timer = 0;

    function animateTrains() {
        // Move train 1 (left to right)
        if (trainDirection === 1) {
            train.position.x += 0.2;
            if (train.position.x > 50) {
                trainDirection = -1;
                train.position.x = 50;
                trainTimer = 0;
            }
        } else {
            train.position.x -= 0.2;
            if (train.position.x < -50) {
                trainDirection = 1;
                train.position.x = -50;
                trainTimer = 0;
            }
        }
        trainTimer += 1;
        if (trainTimer > 600) {
            // Pause for 10 seconds (assuming ~60fps)
            trainTimer = 0;
        }

        // Move train 2 (right to left)
        if (train2Direction === -1) {
            train2.position.x -= 0.2;
            if (train2.position.x < -50) {
                train2Direction = 1;
                train2.position.x = -50;
                train2Timer = 0;
            }
        } else {
            train2.position.x += 0.2;
            if (train2.position.x > 50) {
                train2Direction = -1;
                train2.position.x = 50;
                train2Timer = 0;
            }
        }
        train2Timer += 1;
        if (train2Timer > 600) {
            // Pause for 10 seconds (assuming ~60fps)
            train2Timer = 0;
        }
    }

    // Use local GLB files for main characters and NPCs
    const maleModelUrl = 'Characters/male main.glb';
    const femaleModelUrl = 'Characters/female main.glb';
    const maleNpcModelUrl = 'Characters/male npc.glb';
    const femaleNpcModelUrl = 'Characters/female npc.glb';

    function loadCharacter() {
        const loader = new THREE.GLTFLoader();
        const modelUrl = playerGender === 'female' ? femaleModelUrl : maleModelUrl;
        loader.load(modelUrl, (gltf) => {
            character = gltf.scene;
            character.position.y = 1;
            character.scale.set(1, 1, 1); // Adjust scale as needed
            // Rotate character 90 degrees clockwise around Y axis
            character.rotation.y = -Math.PI / 2;
            scene.add(character);
            gameLoop(); // Start the game loop after the character is loaded
        }, undefined, (error) => {
            console.error(error);
            alert("Failed to load character model. Please refresh the page to try again.");
        });
    }

    // Keyboard controls
    document.addEventListener('keydown', (event) => {
        if (event.code === 'KeyW') {
            moveForward = true;
        }
    });
    document.addEventListener('keyup', (event) => {
        if (event.code === 'KeyW') {
            moveForward = false;
        }
    });

    // Joystick controls
    const joystickContainer = document.getElementById('joystick-container');
    if ('ontouchstart' in window) {
        const joystick = nipplejs.create({ zone: joystickContainer, mode: 'static', position: { left: '50%', top: '50%' } });
        joystick.on('move', (evt, data) => {
            const angle = data.angle.radian;
            const force = data.force;
            if (force > 0) {
                moveForward = Math.sin(angle) > 0.5;
                moveBackward = Math.sin(angle) < -0.5;
                moveLeft = Math.cos(angle) < -0.5;
                moveRight = Math.cos(angle) > 0.5;
            }
        });
        joystick.on('end', () => {
            moveForward = false;
            moveBackward = false;
            moveLeft = false;
            moveRight = false;
        });
    } else {
        joystickContainer.style.display = 'none';
    }

    // NPCs (alternate male and female for crowd)
    const gltfLoader = new THREE.GLTFLoader();
    const npcPositions = [
        [-10, 1, 0], [10, 1, 0], [-8, 1, 2], [8, 1, -2], [-6, 1, 1], [6, 1, -1], [-4, 1, 2], [4, 1, -2]
    ];
    npcPositions.forEach((pos, i) => {
        const url = i % 2 === 0 ? maleNpcModelUrl : femaleNpcModelUrl;
        gltfLoader.load(url, (gltf) => {
            const npc = gltf.scene;
            npc.position.set(...pos);
            npc.scale.set(1, 1, 1);
            // Rotate NPC 90 degrees clockwise around Y axis
            npc.rotation.y = -Math.PI / 2;
            scene.add(npc);
        });
    });

    // Store Labels
    const textureLoader = new THREE.TextureLoader();
    const foodStallTexture = textureLoader.load('https://upload.wikimedia.org/wikipedia/commons/c/ca/%E3%83%9B%E3%83%83%E3%83%88%E9%A3%B2%E6%96%99%E3%81%82%E3%82%8A%E3%81%BE%E3%81%99%E3%80%82_2005_%E9%A7%85%E5%A3%B2%E5%BA%97_%E4%BC%8A%E5%8B%A2%E5%90%8D%E7%89%A9%E8%B5%A4%E7%A6%8F_%283286069718%29.jpg');
    const foodStallMaterial = new THREE.MeshBasicMaterial({ map: foodStallTexture });
    const foodStallGeometry = new THREE.PlaneGeometry(5, 2);
    const foodStall = new THREE.Mesh(foodStallGeometry, foodStallMaterial);
    foodStall.position.set(-5, 4, -9);
    scene.add(foodStall);

    const artworkExhibitionTexture = textureLoader.load('https://upload.wikimedia.org/wikipedia/commons/4/48/Gerard_ter_Borch_-_Portrait_of_the_Magistrates_of_Deventer.jpg?20180216102620');
    const artworkExhibitionMaterial = new THREE.MeshBasicMaterial({ map: artworkExhibitionTexture });
    const artworkExhibitionGeometry = new THREE.PlaneGeometry(5, 2);
    const artworkExhibition = new THREE.Mesh(artworkExhibitionGeometry, artworkExhibitionMaterial);
    artworkExhibition.position.set(5, 4, -9);
    scene.add(artworkExhibition);

    function triggerScene(sceneIndex) {
        const sceneData = scenes[sceneIndex];
        sceneTitle.textContent = sceneData.title;
        sceneDescription.textContent = sceneData.description;
        choicesList.innerHTML = '';
        sceneData.choices.forEach((choice, index) => {
            const li = document.createElement('li');
            li.textContent = choice.text;
            if (index === currentChoiceIndex) {
                li.classList.add('selected');
            }
            choicesList.appendChild(li);
        });
        sceneModal.style.display = 'flex';
    }

    function closeScene() {
        sceneModal.style.display = 'none';
    }

    function handleChoiceSelection(event) {
        if (sceneModal.style.display === 'flex') {
            const choices = choicesList.getElementsByTagName('li');
            if (event.key === 'ArrowUp') {
                currentChoiceIndex = (currentChoiceIndex - 1 + choices.length) % choices.length;
                updateSelectedChoice();
            } else if (event.key === 'ArrowDown') {
                currentChoiceIndex = (currentChoiceIndex + 1) % choices.length;
                updateSelectedChoice();
            } else if (event.key === 'Enter') {
                const selectedChoice = scenes[currentSceneIndex].choices[currentChoiceIndex];
                userResponses.push({ scene: scenes[currentSceneIndex].title, choice: selectedChoice.text });
                timeLeft += selectedChoice.time;
                checkpoints++;
                currentSceneIndex++;
                closeScene();
                if (currentSceneIndex >= scenes.length) {
                    endGame();
                }
            }
        }
    }

    document.addEventListener('keydown', handleChoiceSelection);

    function updateSelectedChoice() {
        const choices = choicesList.getElementsByTagName('li');
        for (let i = 0; i < choices.length; i++) {
            if (i === currentChoiceIndex) {
                choices[i].classList.add('selected');
            } else {
                choices[i].classList.remove('selected');
            }
        }
    }

    function updateUI() {
        timerElement.textContent = `Time: ${timeLeft}`;
        checkpointsElement.textContent = `Checkpoints: ${checkpoints}/5`;
        distanceElement.textContent = `Distance to train: ${distanceToTrain}m`;
    }

    function endGame() {
        if (gameEnded) return;
        gameEnded = true;
        cancelAnimationFrame(gameLoopId);
        clearInterval(timerInterval);
        // Show download button for user choices
        const data = {
            name: playerName,
            gender: playerGender,
            responses: userResponses
        };
        const json = JSON.stringify(data, null, 2);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const downloadButton = document.createElement('a');
        downloadButton.href = url;
        downloadButton.download = 'metro_morality_responses.json';
        downloadButton.textContent = 'Download Report';
        downloadButton.style.position = 'fixed';
        downloadButton.style.top = '50%';
        downloadButton.style.left = '50%';
        downloadButton.style.transform = 'translate(-50%, -50%)';
        downloadButton.style.padding = '1em 2em';
        downloadButton.style.background = '#4caf50';
        downloadButton.style.color = '#fff';
        downloadButton.style.fontSize = '1.2em';
        downloadButton.style.borderRadius = '8px';
        downloadButton.style.zIndex = '9999';
        document.body.appendChild(downloadButton);

        // Show clear message if user caught the metro or not
        if (timeLeft > 0 && checkpoints === scenes.length) {
            alert("Congratulations! You caught the metro just in time!");
        } else {
            alert("You missed the metro. Try again and make different choices!");
        }
    }



    function createScene(sceneIndex) {
        if (createdScenes[sceneIndex]) return;

        const sceneData = scenes[sceneIndex];
        const gltfLoader = new THREE.GLTFLoader();

        if (sceneIndex === 0) {
            const childModelUrl = 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb';
            const vendorModelUrl = 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb';

            gltfLoader.load(childModelUrl, (gltf) => {
                const child = gltf.scene;
                child.position.set(-14, 1, 0);
                child.scale.set(0.4, 0.4, 0.4);
                scene.add(child);
            });

            gltfLoader.load(vendorModelUrl, (gltf) => {
                const vendor = gltf.scene;
                vendor.position.set(-16, 1, 0);
                vendor.scale.set(0.5, 0.5, 0.5);
                scene.add(vendor);
            });

            const foodStallGeometry = new THREE.BoxGeometry(2, 2, 2);
            const foodStallMaterial = new THREE.MeshStandardMaterial({ color: 0x00ff00 });
            const foodStall = new THREE.Mesh(foodStallGeometry, foodStallMaterial);
            foodStall.position.set(-15, 1, -2);
            scene.add(foodStall);
        } else if (sceneIndex === 1) {
            const studentModelUrl = 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb';
            const bullyModelUrl = 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb';

            gltfLoader.load(studentModelUrl, (gltf) => {
                const student = gltf.scene;
                student.position.set(5, 1, 0);
                student.scale.set(0.5, 0.5, 0.5);
                scene.add(student);
            });

            for (let i = 0; i < 3; i++) {
                gltfLoader.load(bullyModelUrl, (gltf) => {
                    const bully = gltf.scene;
                    bully.position.set(i * 2, 1, 0);
                    bully.scale.set(0.5, 0.5, 0.5);
                    scene.add(bully);
                });
            }

            const artworkGeometry = new THREE.PlaneGeometry(2, 2);
            const artworkTexture = new THREE.TextureLoader().load('https://upload.wikimedia.org/wikipedia/commons/4/48/Gerard_ter_Borch_-_Portrait_of_the_Magistrates_of_Deventer.jpg?20180216102620');
            const artworkMaterial = new THREE.MeshBasicMaterial({ map: artworkTexture });
            const artwork = new THREE.Mesh(artworkGeometry, artworkMaterial);
            artwork.position.set(5, 2, -2);
            scene.add(artwork);
        } else if (sceneIndex === 2) {
            const blindManModelUrl = 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb';

            gltfLoader.load(blindManModelUrl, (gltf) => {
                const blindMan = gltf.scene;
                blindMan.position.set(0, 1, -5);
                blindMan.scale.set(0.5, 0.5, 0.5);
                scene.add(blindMan);
            });
        } else if (sceneIndex === 3) {
            const collapsedPersonModelUrl = 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb';

            gltfLoader.load(collapsedPersonModelUrl, (gltf) => {
                const collapsedPerson = gltf.scene;
                collapsedPerson.position.set(15, 0.5, 0);
                collapsedPerson.scale.set(0.5, 0.5, 0.5);
                scene.add(collapsedPerson);
            });
        } else if (sceneIndex === 4) {
            const personModelUrl = 'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf/Soldier.glb';

            gltfLoader.load(personModelUrl, (gltf) => {
                const person = gltf.scene;
                person.position.set(0, 1, 2);
                person.scale.set(0.5, 0.5, 0.5);
                scene.add(person);
            });

            const phoneGeometry = new THREE.BoxGeometry(0.1, 0.2, 0.05);
            const phoneMaterial = new THREE.MeshStandardMaterial({ color: 0x000000 });
            const phone = new THREE.Mesh(phoneGeometry, phoneMaterial);
            phone.position.set(0, 0.1, 5.5);
            scene.add(phone);
        }

        createdScenes[sceneIndex] = true;
    }

    function gameLoop() {
        gameLoopId = requestAnimationFrame(gameLoop);

        // Metro train animation: two trains, both directions, every 10 seconds
        animateTrains();

        const speed = 0.1;
        if (character) {
            if (moveForward) character.position.x += speed;

            // Boundaries: lock Z axis for straight movement
            character.position.z = 0;
            character.position.x = Math.max(-9, Math.min(100, character.position.x));

            // Update distance to train: train is at x=24, player starts at x=-9
            // When player reaches x=24, distance is 0
            distanceToTrain = Math.max(0, Math.round(24 - character.position.x));

            // 3rd person camera: follows behind character, offset on X axis
            camera.position.x = character.position.x - 4;
            camera.position.y = character.position.y + 3;
            camera.position.z = character.position.z + 8;
            camera.lookAt(character.position.x, character.position.y + 1, character.position.z);

            // Chronological scene triggers (along X axis)
            if (currentSceneIndex < scenes.length) {
                // Each scene is triggered at a specific X position
                const sceneTriggerX = [0, 4, 8, 12, 16];
                if (character.position.x >= sceneTriggerX[currentSceneIndex]) {
                    createScene(currentSceneIndex);
                    triggerScene(currentSceneIndex);
                }
            }
        }

        // Update UI
        updateUI();

        renderer.render(scene, camera);
    }

    // Handle window resizing
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }, false);

    // Platform
    const platformTexture = new THREE.TextureLoader().load('https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/%E0%A6%B6%E0%A6%BF%E0%A6%AF%E0%A6%BC%E0%A6%BE%E0%A6%B2%E0%A6%A6%E0%A6%B9_%E0%A6%AE%E0%A7%87%E0%A6%9F%E0%A7%8D%E0%A6%B0%E0%A7%8B_%E0%A6%B8%E0%A7%8D%E0%A6%9F%E0%A7%87%E0%A6%B6%E0%A6%A8%E0%A7%87%E0%A6%B0_%E0%A6%AA%E0%A7%8D%E0%A6%B2%E0%A7%8D%E0%A6%AF%E0%A6%BE%E0%A6%9F%E0%A6%AB%E0%A6%B0%E0%A7%8D%E0%A6%AE_%E0%A6%B8%E0%A7%8D%E0%A6%A4%E0%A6%B0_%E0%A6%A5%E0%A7%87%E0%A6%95%E0%A7%87_%E0%A6%95%E0%A6%A8%E0%A6%95%E0%A7%8B%E0%A6%B0%E0%A7%8D%E0%A6%B8_%E0%A6%B8%E0%A7%8D%E0%A6%A4%E0%A6%B0%E0%A6%95%E0%A7%87_%E0%A6%B8%E0%A6%82%E0%A6%AF%E0%A7%8B%E0%A6%97%E0%A6%95%E0%A6%BE%E0%A6%B0%E0%A7%80_%E0%A6%8F%E0%A6%B8%E0%A7%8D%E0%A6%95%E0%A7%87%E0%A6%B2%E0%A7%87%E0%A6%9F%E0%A6%B0_%E0%A7%A9.jpg/1200px-thumbnail.jpg?20221001042039');
    const platformMaterial = new THREE.MeshStandardMaterial({ map: platformTexture });
    const platformGeometry = new THREE.BoxGeometry(50, 1, 20);
    const platform = new THREE.Mesh(platformGeometry, platformMaterial);
    scene.add(platform);

    // Tracks
    const trackTexture = new THREE.TextureLoader().load('https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Maidan_metro_station%2C_Kolkata.jpg/1200px-Maidan_metro_station%2C_Kolkata.jpg?20220502225506');
    const trackMaterial = new THREE.MeshStandardMaterial({ map: trackTexture });
    const trackGeometry = new THREE.BoxGeometry(50, 0.1, 0.5);
    const track1 = new THREE.Mesh(trackGeometry, trackMaterial);
    track1.position.set(0, 0.6, 5);
    scene.add(track1);
    const track2 = new THREE.Mesh(trackGeometry, trackMaterial);
    track2.position.set(0, 0.6, 6);
    scene.add(track2);

    // Walls
    const wallTexture = new THREE.TextureLoader().load('https://upload.wikimedia.org/wikipedia/commons/thumb/e/ee/Kolkata_Bowbazar_1.jpg/1200px-Kolkata_Bowbazar_1.jpg?20110218231032');
    const wallMaterial = new THREE.MeshStandardMaterial({ map: wallTexture });
    const wallGeometry = new THREE.BoxGeometry(50, 10, 1);
    const backWall = new THREE.Mesh(wallGeometry, wallMaterial);
    backWall.position.set(0, 5, -10);
    scene.add(backWall);

    // Ground
    const groundGeometry = new THREE.PlaneGeometry(100, 100);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x404040, side: THREE.DoubleSide });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    scene.add(ground);

    // Initial camera position (rotated)
    camera.position.set(-8, 5, 0);
    camera.lookAt(0, 1, 0);
});