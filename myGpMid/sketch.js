/*                              COMMENTARY
In this snooker game I ensured a user-friendly design with a focus on intuitive gameplay for both beginners and seasoned players. 
When game is first ran, the user is presented with a Main instruction menu that helps user to choose modes, change restitution level and learn about different instructions e.g. choosing modes and game controls. 
Similarly, appropriate messages are printed on screen in when user is playing the game e.g. Error messages, game over message, and returning to main menu option.

I adopted a mouse-based approach for cue controls, mimicking the controls of majority computer-based snooker games.
Players are able to position the mouse cursor over the desired cue ball location in the D-zone.
A line and a small ellipse shows the aiming direction and point.
A mouse click initiates the cue hit, the force of hit is kept within a limit and is controlled by a power meter placed under the table, whose value user can control using right and left arrow keys using keyboard. 
This way both mouse and keyboard controls were used to give a well-rounded controlling system. Based on value of power meter the distance of cue stick from cue ball increases or decreases.

Then there are 2 modes in this game, these employs the built-in p5.js random function to scatter red balls realistically across the table within its defined boundaries.
This ensures different starting positions for all red balls whenever mode 2 is run. The random function used prevents balls from occupying the same space or falling into pockets at the outset as the positions are constrained to a limit, creating a balanced and realistic setup for each game.
Mode 3 also uses same random function but extends it to include all balls except the cue ball.
The random function assigns them random positions on the table, adhering to the same restrictions as Mode 2 (no overlapping or falling into pockets). 
This results in a completely unique starting configuration for each game, adding a layer of fresh challenge.

For the extension I introduced a new mode and a new feature. The 4th mode introduces a time pressure. In this mode user is supposed to pocket all balls within 5 minutes, these balls include 6 red balls placed next to a pocket each, and all colored balls in their original position. 
However, the real twist comes with two obstacles placed in the center of the table, these are propellers rotating at random speeds within a set limit.
These unpredictable obstacles add a significant challenge as balls can be deflected in unexpected directions, demanding even more precise aiming and strategic timing.
The new feature I added is a bounce value slider on main menu, It allows players to adjust the restitution (bounciness) of all colliding bodies which include the cushions, the obstacles and the balls within a specified range (e.g., 0.7 to 1.2).
Players who enjoy a faster game with balls traveling further after contact can increase the bounce value.
On the other hand, those who prefer a more controlled experience can opt for a lower bounce value
*/


// Matter.js aliases for easy access
var Engine = Matter.Engine;
var World = Matter.World;
var Bodies = Matter.Bodies;
var Body = Matter.Body;

// Game state variables
var menu = true; // Main menu visibility
var mode = null; // Game mode
var engine; // Physics engine
var cueBody; // Cue ball object

var cueStickMoving = false; // Cue stick movement state
var cueStickDistance; // Distance of the cue stick from the cue ball

var positioningCue = true; // State for positioning the cue ball
var cuePotted = false; // Cue ball potted state
var ballsInPocket = []; // List of potted balls
var error = false; // Error state
var impactMessage = ""; // Message for ball impacts
var collisionStates = new Map(); // States for collisions
var cushions = []; // List of cushion objects
var pocketsArr = []; // List of pocket objects
var redBalls = []; // Array of Cushions
var obstacles = []; // List of obstacle objects
var coloredBalls = {}; // Object holding colored ball objects
var coloredBallsLeft = 6; // Number of colored balls left to pot
var messageStartTime; // Start time for messages

var cue; // Cue stick object
var constrainedAimX; // Constrained aim X position
var constrainedAimY; // Constrained aim Y position
var constrainedMouseX; // Constrained mouse X position
var constrainedMouseY; // Constrained mouse Y position

var tableLength = 800; // Length of the table
var tableWidth; // Width of the table
var ballRadius; // Radius of the balls
var tableBorder; // Width of the table border
var maxPower; // Maximum power for striking
var powerFactor; // Factor for calculating strike power
var meterVal = 50; //Initial Value for power meter

// Timer variables
var gameStartTime; // Start time of the game
var gameTimeLimit = 5 * 60 * 1000; // Game time limit (5 minutes in milliseconds)
var gameOver = false; // Game over state

// Slider for bounce value
var bounceVal = 1; // Default bounce value
var bounceValSlider; // Slider for adjusting bounce value
var backgroundImage; // Background image
var canvasWidth; // Width of the canvas
var canvasHeight; // Height of the canvas

// Preload function to load assets
function preload() {
    cueHitSound1 = loadSound('assets/cueHit1.wav'); // Load cue hit sound
    clackSound = loadSound('assets/ballClack.wav')
    clackSound.setVolume(0.1); // Set volume to 10%
    potSound = loadSound('assets/ballPot.wav'); // Load ball pot sound
    backgroundImage = loadImage('assets/floor2.jpg'); // Load background image
}

// Setup function to initialize the game
function setup() {
    canvasWidth = 1000;
    canvasHeight = 600;
    createCanvas(canvasWidth, canvasHeight);
    engine = Engine.create();

    engine.world.gravity.y = 0; //no vertical gravity

    //table measurements
    tableWidth = tableLength / 2;
    ballRadius = tableWidth / 36;
    tableBorder = ballRadius * 34 / 28;
    maxPower = 0.2;
    powerFactor = 0.12;

    setCushionPos();
    setPocketPos();
    cue = new Cue();
    generateRedBalls();
    generateColoredBalls();
    cueStickDistance = 50;
    //Slider for bounce value/Restitution of Bodies
    bounceValSlider = createSlider(0.7, 1.2, 0.9, 0.1); // min: 0.7, max: 1.2, initial: 0.9, step: 0.1
    bounceValSlider.position(canvasWidth / 2-70, canvasHeight - 50); // Position the slider

}

function draw() {
    //using an image as the background
    image(backgroundImage, 0, 0, canvasWidth, canvasHeight);
    selectMode(); //calling selectMode menu

    if (!menu) {
        drawTable(); // Draw the table
        Engine.update(engine); // Update the physics engine
        drawWalls(); // Draw table walls
        drawCushions(); // Draw cushions
        drawRedBalls(); // Draw red balls
        drawColoredBalls(); // Draw colored balls
        powerMeter(); // Draw power meter
        impactListener(); // Listen for ball impacts
        drawCueBall(); // Draw the cue ball
        drawPocketBorder(); // Draw pocket borders
        drawPockets(); // Draw pockets
        checkBallinPocket(); // Check for a potted ball continuously
        allBallsPotted(); // Check if all balls are potted
        updateStickPos(); // Update cue stick position
        resetText(); // Display reset text
    }
    // Draw obstacles if in extension mode
    if (mode == 4) {
        drawObstacles();
    }

    // Display game over message if time is up
    if (gameOver && coloredBallsLeft !== 0) {
        displayGameOver();
        return; // Skip the rest of the draw function
    }

    // Check the game timer if mode is '4'
    if (mode == 4 && !gameOver) {
        let elapsedTime = millis() - gameStartTime;
        var remainingTime = gameTimeLimit - elapsedTime;
        if (remainingTime <= 0) {

            gameOver = true;
        } else {
            displayRemainingTime(remainingTime);
        }
    }

    // Adjust power meter value with arrow keys
    if (keyIsDown(37) && !menu && meterVal >= 5) {
        meterVal -= 2;
    }
    if (keyIsDown(39) && !menu && meterVal <= 98) {
        meterVal += 2;
    }

    // Draw white D-zone at mouse position if cue ball is potted or being positioned
    if (cuePotted || (positioningCue && !menu)) {
        placeCueBall();
    }

    // Display error message if there is an error
    if (error) {
        printError();
    }
}

// Function to draw the table
function drawTable() {
    fill(20, 88, 33, 100);
    rectMode(CENTER);
    rect(canvasWidth / 2, canvasHeight / 2, tableLength, tableWidth);
    stroke(255);
    strokeWeight(1);
    line(canvasWidth / 2 - tableWidth * 6 / 11, canvasHeight / 2 - tableWidth / 2, canvasWidth / 2 - tableWidth * 6 / 11, canvasHeight / 2 + tableWidth / 2);
    arc(canvasWidth / 2 - tableWidth * 6 / 11, canvasHeight / 2, tableWidth / 3, tableWidth / 3, PI / 2, 3 * PI / 2);

}

// Function to draw the table walls
function drawWalls() {

    noStroke();
    fill(88, 33, 20);
    rect(canvasWidth / 2 - tableWidth / 2, canvasHeight / 2 - tableWidth / 2 - tableBorder / 2, tableLength / 2.2, tableBorder * 1.5, 0, 0, 10, 0);
    rect(canvasWidth / 2 + tableWidth / 2, canvasHeight / 2 - tableWidth / 2 - tableBorder / 2, tableLength / 2.2, tableBorder * 1.5, 0, 0, 0, 10);

    rect(canvasWidth / 2 - tableWidth / 2, canvasHeight / 2 + tableWidth / 2 + tableBorder / 2, tableLength / 2.2, tableBorder * 1.5, 0, 10, 0, 0);
    rect(canvasWidth / 2 + tableWidth / 2, canvasHeight / 2 + tableWidth / 2 + tableBorder / 2, tableLength / 2.2, tableBorder * 1.5, 10, 0, 0, 0);

    rect(canvasWidth / 2 + tableWidth + tableBorder / 2, canvasHeight / 2, tableBorder * 1.5, tableLength / 2.2);
    rect(canvasWidth / 2 - tableWidth - tableBorder / 2, canvasHeight / 2, tableBorder * 1.5, tableLength / 2.2);
}

// Cushion class to define cushion objects
class Cushion {
    constructor(x, y, length, height, angle, vertices = null) {
        this.posX = x;
        this.posY = y;
        this.length = length;
        this.height = height;
        this.angle = angle;
        this.options = { isStatic: true, restitution: bounceVal, friction: 0.01 };

        if (vertices) {
            this.body = Bodies.fromVertices(this.posX, this.posY, vertices, this.options);
        } else {
            this.body = Bodies.trapezoid(this.posX, this.posY, length, height, angle, this.options);
        }
        World.add(engine.world, this.body);
    }

    render() {
        drawVertices(this.body.vertices);
    }
}

// Function to set cushion positions
function setCushionPos() {
    // Top cushions
    cushions.push(new Cushion(canvasWidth / 2 - tableWidth / 2, canvasHeight / 2 - tableWidth / 2 - tableBorder / 2 + ballRadius * 1.5, tableLength / 2 - ballRadius * 7, tableBorder * 1.2, -0.1));
    cushions.push(new Cushion(canvasWidth / 2 + tableWidth / 2, canvasHeight / 2 - tableWidth / 2 - tableBorder / 2 + ballRadius * 1.5, tableLength / 2 - ballRadius * 7, tableBorder * 1.2, -0.1));

    // Bottom cushions
    cushions.push(new Cushion(canvasWidth / 2 - tableWidth / 2, canvasHeight / 2 + tableWidth / 2 + tableBorder / 2 - ballRadius * 1.5, tableLength / 2 - ballRadius * 4, tableBorder * 1.2, 0.1));
    cushions.push(new Cushion(canvasWidth / 2 + tableWidth / 2, canvasHeight / 2 + tableWidth / 2 + tableBorder / 2 - ballRadius * 1.5, tableLength / 2 - ballRadius * 4, tableBorder * 1.2, 0.1));

    // Right cushion (vertices)
    cushions.push(new Cushion(canvasWidth / 2 + tableWidth + tableBorder - ballRadius * 2, canvasHeight / 2, null, null, null, [
        { x: 0, y: -tableWidth / 2 + ballRadius * 2 + 17 },
        { x: 0, y: tableWidth / 2 - ballRadius * 2 - 17 },
        { x: tableBorder * 1.2, y: tableWidth / 2 - ballRadius * 2 },
        { x: tableBorder * 1.2, y: -tableWidth / 2 + ballRadius * 2 }
    ]));

    // Left cushion (vertices)
    cushions.push(new Cushion(canvasWidth / 2 - tableWidth - tableBorder + ballRadius * 2, canvasHeight / 2, null, null, null, [
        { x: tableBorder * 1.2, y: -tableWidth / 2 + ballRadius * 2 + 17 },
        { x: tableBorder * 1.2, y: tableWidth / 2 - ballRadius * 2 - 17 },
        { x: 0, y: tableWidth / 2 - ballRadius * 2 },
        { x: 0, y: -tableWidth / 2 + ballRadius * 2 }
    ]));

}

// Function to draw cushions
function drawCushions() {
    stroke(0, 0, 0, 50);
    fill(20, 110, 33, 140);
    for (let i = 0; i < cushions.length; i++) {
        cushions[i].render();
    }
}

// Pocket class to define pocket objects
class Pocket {
    constructor(x, y, radius) {
        this.posX = x;
        this.posY = y;
        this.radius = radius;
    }

    render() {
        fill(0, 0, 0);
        noStroke();
        //multiplied by 2 because this.radius return the radius of ball whereas ellipse works with diameter
        ellipse(this.posX, this.posY, this.radius * 2);
    }
}

// Function to set pocket positions
function setPocketPos() {
    //right
    let pocket1 = new Pocket(canvasWidth / 2 + tableLength / 2 - 8, canvasHeight / 2 + tableWidth / 2 - 8, ballRadius * 1.5);
    pocketsArr.push(pocket1);
    let pocket2 = new Pocket(canvasWidth / 2 + tableLength / 2 - 8, canvasHeight / 2 - tableWidth / 2 + 8, ballRadius * 1.5);
    pocketsArr.push(pocket2);

    //mid
    let pocket3 = new Pocket(canvasWidth / 2, canvasHeight / 2 + tableWidth / 2 - 5, ballRadius * 1.5);
    pocketsArr.push(pocket3);
    let pocket4 = new Pocket(canvasWidth / 2, canvasHeight / 2 - tableWidth / 2 + 5, ballRadius * 1.5);
    pocketsArr.push(pocket4);

    //left
    let pocket5 = new Pocket(canvasWidth / 2 - tableLength / 2 + 8, canvasHeight / 2 + tableWidth / 2 - 8, ballRadius * 1.5);
    pocketsArr.push(pocket5);
    let pocket6 = new Pocket(canvasWidth / 2 - tableLength / 2 + 8, canvasHeight / 2 - tableWidth / 2 + 8, ballRadius * 1.5);
    pocketsArr.push(pocket6);
}

// Function to draw pocket borders
function drawPocketBorder() {
    fill("#f1d74a");
    noStroke();
    //right
    rect(canvasWidth / 2 + tableLength / 2 - tableBorder * 1.3, canvasHeight / 2 - tableWidth / 2 - tableBorder * 1.2, tableBorder * 2.5, tableBorder * 2.5, 0, 15, 0, 0);
    rect(canvasWidth / 2 + tableLength / 2 - tableBorder * 1.3, canvasHeight / 2 + tableWidth / 2 - tableBorder * 1.3, tableBorder * 2.5, tableBorder * 2.5, 0, 0, 15, 0);
    //mid
    rect(canvasWidth / 2 - 20, canvasHeight / 2 + tableWidth / 2, 40, 17);
    rect(canvasWidth / 2 - 20, canvasHeight / 2 - tableWidth / 2 - tableBorder * 1.2, 40, 17);
    //left
    rect(canvasWidth / 2 - tableLength / 2 - tableBorder * 1.2, canvasHeight / 2 - tableWidth / 2 - tableBorder * 1.2, tableBorder * 2.5, tableBorder * 2.5, 15, 0, 0, 0);
    rect(canvasWidth / 2 - tableLength / 2 - tableBorder * 1.2, canvasHeight / 2 + tableWidth / 2 - tableBorder * 1.3, tableBorder * 2.5, tableBorder * 2.5, 0, 0, 0, 15);
};

// Function to draw pockets
function drawPockets() {
    for (let i = 0; i < pocketsArr.length; i++) {
        pocketsArr[i].render();
    }
}

// Obstacle class to define obstacle objects
class Obstacle {
    constructor(x, y, length, width, angleSpeed) {
        this.posX = x;
        this.posY = y;
        this.length = length;
        this.width = width;
        this.angle = 0;
        this.angleSpeed = angleSpeed;
        this.body = Bodies.rectangle(x, y, length, width, { isStatic: true, restitution: bounceVal });
        World.add(engine.world, this.body);
    }

    render() {
        this.angle += this.angleSpeed;
        Body.setAngle(this.body, this.angle);
        push();
        strokeWeight(0.5);
        fill((209, 216, 221));
        drawVertices(this.body.vertices);
        pop();
    }
}

// Function to set obstacle positions
function setObstaclePos() {
    obstacles.push(new Obstacle(canvasWidth / 2 - 100, canvasHeight / 2, 150, 10, random(0.03, 0.06)));
    obstacles.push(new Obstacle(canvasWidth / 2 + 200, canvasHeight / 2, 150, 10, random(0.03, 0.06)));
}

// Function to draw obstacles
function drawObstacles() {
    for (let i = 0; i < obstacles.length; i++) {
        obstacles[i].render();
    }
}

// Cue class to define the cue ball and related functions
class Cue {
    constructor() {
        this.start = new p5.Vector();
        this.aim = new p5.Vector(0, 0);
    }
    generate(x, y) {
        cueBody = Bodies.circle(x, y, ballRadius, { restitution: bounceVal, friction: 0.01 });
        World.add(engine.world, [cueBody]);
    }

    // Show the aim line
    showAim(cueBody, mouseX, mouseY) {
        //constraining aim inside snooker table
        constrainedAimX = constrain(mouseX, canvasWidth / 2 - tableWidth, tableLength + tableWidth / 2);
        constrainedAimY = constrain(mouseY, canvasHeight / 2 - tableWidth / 2, tableWidth * 1.3);
        this.start = createVector(cueBody.position.x, cueBody.position.y);
        let end = createVector(constrainedAimX, constrainedAimY);
        this.aim = p5.Vector.sub(end, this.start);
        this.aim.limit(tableLength);
        line(this.start.x, this.start.y, this.start.x + this.aim.x, this.start.y + this.aim.y);
        fill(255, 255, 255, 100);
        ellipse(this.start.x + this.aim.x, this.start.y + this.aim.y, ballRadius, ballRadius);
    }

    // Hit the cue ball with the specified power
    hit(ball, strikePower) {
        let aim = this.aim.copy();
        aim.normalize(); // Normalize the aim to get a unit vector
        let forceMagnitude = strikePower * powerFactor; // Calculate the force magnitude
        Body.applyForce(ball, ball.position, { x: aim.x * forceMagnitude, y: aim.y * forceMagnitude });
    }
}

// Function to generate the cue ball
function drawCueBall() {
    if (!cuePotted && !positioningCue && cueBody.vertices) {
        stroke(0, 0, 255)
        strokeWeight(0.5)
        fill(255);
        drawVertices(cueBody.vertices);
    }
    else {
        return false;
    }
}

// Function to place the cue ball in the D-zone
function placeCueBall() {
    let centerX = canvasWidth / 2 - tableWidth * 6 / 11;
    let centerY = canvasHeight / 2;
    let dRadius = tableWidth / 6;

    let distance = dist(mouseX, mouseY, centerX, centerY);
    let angle = atan2(mouseY - centerY, mouseX - centerX);

    // Check if the mouse is outside the semicircle or on the right side of the center
    if (distance > dRadius || mouseX > centerX) {
        // Constrain the mouse position to the edge of the semicircle
        constrainedMouseX = centerX + cos(angle) * dRadius;
        constrainedMouseY = centerY + sin(angle) * dRadius;

        // Ensure the cue ball does not go to the right side of centerX
        if (constrainedMouseX > centerX) {
            constrainedMouseX = centerX;
        }
    } else {
        // If within the semicircle, use the mouse position directly
        constrainedMouseX = mouseX;
        constrainedMouseY = mouseY;
    }
    noStroke();
    // Draw white circle at the constrained mouse position
    fill(255, 255, 255, 150);
    ellipse(constrainedMouseX, constrainedMouseY, ballRadius * 2);
}

// Function to draw the cue stick
function drawCueStick() {
    // Define the dimensions of the cue stick
    let handleLength = 50;
    let handleWidth = 8;
    let stickLength = 200;
    let stickBaseWidth = 5;
    let stickTipWidth = 2;

    fill(150, 75, 0);
    stroke(0);
    strokeWeight(0.5);
    beginShape();
    vertex(-25 - cueStickDistance, -stickTipWidth / 2);
    vertex(-25 - cueStickDistance, stickTipWidth / 2);
    vertex(-stickLength - cueStickDistance, stickBaseWidth / 2);
    vertex(-stickLength - cueStickDistance, -stickBaseWidth / 2);
    endShape(CLOSE);

    //black handle
    fill(0);
    beginShape();
    vertex(-stickLength - cueStickDistance, -stickBaseWidth / 2);
    vertex(-stickLength - cueStickDistance, stickBaseWidth / 2);
    vertex(-stickLength - handleLength - cueStickDistance, handleWidth / 3);
    vertex(-stickLength - handleLength - cueStickDistance, -handleWidth / 3);
    endShape(CLOSE);
}

// Function to update cue stick position
function updateStickPos() {
    if (cueStickMoving && !error && !menu && cueBody && cueBody.speed <= 0.1) {
        cueStickDistance -= 5;
        if (cueStickDistance < -5) {
            let strikePower = map(meterVal, 0, 100, 0, maxPower);
            cue.hit(cueBody, strikePower);
            cueHitSound1.play();
            cueStickMoving = false;
        }
    } if (!cueStickMoving && !error && !menu && cueBody && cueBody.speed <= 0.1) {
        cueStickDistance = map(meterVal, 0, 100, 5, 80);
    }
}

// Function to draw the aim line
function drawAimLine() {
    if (!cuePotted && !positioningCue) {
        strokeWeight(2);
        stroke(255, 255, 255, 150);
        cue.showAim(cueBody, mouseX, mouseY);
        let angle = atan2(mouseY - cueBody.position.y, mouseX - cueBody.position.x);
        push();
        translate(cueBody.position.x, cueBody.position.y);
        rotate(angle);
        drawCueStick();
        pop();
    }
}

// Function to check if the cue ball is potted
function cueBallPotted(pocket, ball) {
    if (ball) {
        let displacement = dist(pocket.posX, pocket.posY, ball.position.x, ball.position.y);
        if (displacement < pocket.radius * 1.5) {
            World.remove(engine.world, ball);
            cuePotted = true;
        }
    }
}

// Function to generate red balls
function generateRedBalls() {
    let columns = 5;

    for (let columnNumber = 0; columnNumber < columns; columnNumber++) {
        for (let rows = 0; rows <= columnNumber; rows++) {
            let ball = Bodies.circle(canvasWidth / 2 + tableLength * 0.2 + columnNumber * ballRadius * 2, rows * ballRadius * 2 + canvasHeight / 2 - columnNumber * ballRadius, ballRadius, { restitution: bounceVal, friction: 0.01 });
            redBalls.push(ball);
        }
    }
    World.add(engine.world, redBalls);
}

// Function to draw red balls
function drawRedBalls() {
    stroke(0);
    fill(220, 0, 0);
    for (let i = 0; i < redBalls.length; i++) {
        drawVertices(redBalls[i].vertices);
    }
}

// Function to check if a red ball is potted
function redBallPotted(pocket, ball) {
    if (ball) {
        let displacement = dist(pocket.posX, pocket.posY, ball.position.x, ball.position.y);
        if (displacement < pocket.radius * 1.5) {
            let redIndex = redBalls.indexOf(ball);
            if (redIndex !== -1) {
                World.remove(engine.world, ball);
                ballsInPocket.push('redball');
                potSound.play();
                redBalls.splice(redIndex, 1);
            }
        }
    }
}

// ColoredBalls class to define colored ball objects
class ColoredBalls {
    constructor(x, y, fillValue) {
        this.posX = x;
        this.posY = y;
        this.fillValue = fillValue;
        this.body = Bodies.circle(x, y, ballRadius, { restitution: bounceVal, friction: 0.01 });
        World.add(engine.world, this.body);
    }

    render() {
        fill(this.fillValue);
        drawVertices(this.body.vertices);
    }
}

// Function to generate colored balls objects
function generateColoredBalls() {
    coloredBalls.blueBall = new ColoredBalls(canvasWidth / 2, canvasHeight / 2, [0, 0, 230]);
    coloredBalls.blackBall = new ColoredBalls(canvasWidth / 2 + tableLength * 0.4, canvasHeight / 2, [0]);
    coloredBalls.pinkBall = new ColoredBalls(canvasWidth / 2 + tableLength * 0.2 - ballRadius * 2, canvasHeight / 2, [241, 156, 187]);
    coloredBalls.yellowBall = new ColoredBalls(canvasWidth / 2 - tableWidth * 6 / 11, canvasHeight / 2 + tableWidth / 6, [255, 255, 0]);
    coloredBalls.brownBall = new ColoredBalls(canvasWidth / 2 - tableWidth * 6 / 11, canvasHeight / 2, [139, 69, 19]);
    coloredBalls.greenBall = new ColoredBalls(canvasWidth / 2 - tableWidth * 6 / 11, canvasHeight / 2 - tableWidth / 6, [0, 230, 0]);
}

// Function to draw colored balls
function drawColoredBalls() {
    for (let color in coloredBalls) {
        coloredBalls[color].render();
    }
}

// Function to replace a colored ball to its original location if potted before redballs
function replaceColoredBall(ball) {
    if (ball) {
        World.remove(engine.world, ball.body);

        if (redBalls.length > 0) {
            let positionX;
            let positionY;

            if (mode == 3) {
                positionX = random(canvasWidth / 2 - tableWidth / 2 + ballRadius, canvasWidth / 2 + tableWidth / 2 - ballRadius);
                positionY = random(height / 2 - tableWidth / 2 + ballRadius, canvasHeight / 2 + tableWidth / 2 - ballRadius);
            } else {
                positionX = ball.posX;
                positionY = ball.posY;
            }

            Body.setPosition(ball.body, { x: positionX, y: positionY });
            Body.setVelocity(ball.body, { x: 0, y: 0 });

            World.add(engine.world, ball.body);

            if (ballsInPocket.length >= 2) {
                //If the last two balls that were potted are colored, error occurs
                let lastPottedBall = ballsInPocket[ballsInPocket.length - 1];
                let secondLastPottedBall = ballsInPocket[ballsInPocket.length - 2];

                if (lastPottedBall === secondLastPottedBall) {
                    error = true;
                    cuePotted = true;
                }
            }
        }
    }
}

// Function to check if a colored ball is potted
function coloredBallPotted(pocket, ball, ballColor) {
    if (ball) {
        let displacement = dist(pocket.posX, pocket.posY, ball.position.x, ball.position.y);
        if (displacement < pocket.radius * 1.5) {
            potSound.play();
            if (redBalls.length != 0) {
                ballsInPocket.push("colored");
                replaceColoredBall(ballColor);
            } else if (redBalls.length == 0) {
                World.remove(engine.world, ballColor.body);
                Body.setPosition(ballColor.body, { x: -100, y: -100 });
                coloredBallsLeft--;
            }
        }
    }
}

// Function to check if any ball is in any pocket
function checkBallinPocket() {
    if (cueBody) {
        for (let i = 0; i < pocketsArr.length; i++) {
            cueBallPotted(pocketsArr[i], cueBody);
        }

        for (let i = 0; i < redBalls.length; i++) {
            for (let j = 0; j < pocketsArr.length; j++) {
                redBallPotted(pocketsArr[j], redBalls[i],);
            }
        }

        for (let i = 0; i < pocketsArr.length; i++) {
            for (let color in coloredBalls) {
                coloredBallPotted(pocketsArr[i], coloredBalls[color].body, coloredBalls[color]);
            }
        }

        // Draw aim line only if cue ball is almost stationary
        if (cueBody.speed <= 0.1) {
            drawAimLine();
        }
    }
}


// Function to check for ball collisions
function checkImpact(bodyA, bodyB) {
    if (bodyA && bodyB) {
        var collisionPair = Matter.Query.collides(bodyA, [bodyB]);
        let key = `${bodyA.id}-${bodyB.id}`; // Unique key for the collision pair

        if (collisionPair.length > 0) {
            if (!collisionStates.get(key)) {
                // Play sound on initial collision
                clackSound.play();
                collisionStates.set(key, true); // Update collision state
            }
            return true;
        } else {
            collisionStates.set(key, false);
            return false;
        }
    }

}

function impactListener() {
    // Combine all bodies into a single array
    let allBodies = [];

    // Add cueBall
    if (cueBody) {
        allBodies.push(cueBody);
    }

    // Add red balls
    for (let i = 0; i < redBalls.length; i++) {
        allBodies.push(redBalls[i]);
    }

    // Add colored balls
    for (let color in coloredBalls) {
        allBodies.push(coloredBalls[color].body);
    }

    // Add cushions
    for (let j = 0; j < cushions.length; j++) {
        allBodies.push(cushions[j].body);
    }

    // Add obstacles
    for (let i = 0; i < obstacles.length; i++) {
        allBodies.push(obstacles[i].body);
    }

    // Check for collisions between any two bodies
    for (let i = 0; i < allBodies.length; i++) {
        for (let j = i + 1; j < allBodies.length; j++) {
            if (checkImpact(allBodies[i], allBodies[j])) {
                if (allBodies[i] === cueBody) {
                    let bodyType = getBodyType(allBodies[j]);
                    if (bodyType) {
                        impactMessage = `Cue collided with ${bodyType}`;
                    }
                } else if (allBodies[j] === cueBody) {
                    let bodyType = getBodyType(allBodies[i]);
                    if (bodyType) {
                        impactMessage = `Cue collided with ${bodyType}`;
                    }
                }
            }
        }
    }

    if (impactMessage != "") {
        strokeWeight(1);
        stroke(0);
        fill(255);
        textSize(22);
        textAlign(CENTER, CENTER);
        text(impactMessage, canvasWidth / 2, canvasHeight / 15);
    }
}

// Function to get the type of a body
function getBodyType(body) {
    if (body === cueBody) return "Cue";
    for (let i = 0; i < redBalls.length; i++) {
        if (body === redBalls[i]) return "Red ball";
    }
    for (let i in coloredBalls) {
        if (body === coloredBalls[i].body) return i;
    }
    for (let i = 0; i < cushions.length; i++) {
        if (body === cushions[i].body) return "Cushion";
    }
    for (let i = 0; i < obstacles.length; i++) {
        if (body === obstacles[i].body) return "Obstacle";
    }
    return "Unknown";
}


// Function to display the game mode selection menu
function selectMode() {
    if (menu) {
        strokeWeight(2);
        stroke(255);
        fill(0);
        textSize(40);
        textAlign(CENTER, CENTER);
        text("WELCOME TO MY SNOOKER GAME ", canvasWidth / 2, canvasHeight / 6);
        stroke(0);
        fill(255);
        textSize(18);
        text("Choose from the following game modes by pressing respective number", canvasWidth / 2, canvasHeight / 3);
        text("1. Normal Mode", canvasWidth / 2, canvasHeight / 2.5);
        text("2. Red balls placed at random positions ", canvasWidth / 2, canvasHeight / 2.5 + 30);
        text("3. All balls placed at random positions ", canvasWidth / 2, canvasHeight / 2.5 + 60);
        text("4. Extension Mode", canvasWidth / 2, canvasHeight / 2.5 + 90);

        text("Extension Mode [4] is a Timed mode where 6 Red balls are placed next to pockets and you have to overcome obstacles", canvasWidth / 2, canvasHeight / 2.5 + 120);

        text("Instructions: ", canvasWidth / 2, canvasHeight / 2.5 + 170);
        text("Press Right Arrow to increase Hitting power", canvasWidth / 2, canvasHeight / 2.5 + 200);
        text("Press Left Arrow to decrease Hitting power", canvasWidth / 2, canvasHeight / 2.5 + 230);
        text("You can set Bounce level of Balls using the slider before starting game", canvasWidth / 2, canvasHeight / 2.5 + 260);
        text("You can only put Cue ball in D-zone", canvasWidth / 2, canvasHeight / 2.5 + 350);


        bounceValSlider.show();
        bounceVal = bounceValSlider.value();
        // Display the slider value below the slider
        text('Bounce Value: ' + bounceVal, canvasWidth / 2, canvasHeight / 2.5 + 290);


        if (mode == 1) {
            menu = false;
            cuePotted = true;
        }
        else if (mode == 2) {
            menu = false;
            cuePotted = true;
            redRandom();

        }
        else if (mode == 3) {
            menu = false;
            cuePotted = true;
            allRandom();
        }
        else if (mode == 4) {
            menu = false;
            cuePotted = true;
            placeByPockets();
            setObstaclePos();
        }

    } else {
        bounceValSlider.hide();
    }
}

// Function to place red balls at random positions
function redRandom() {
    for (let i = 0; i < redBalls.length; i++) {
        let posX = random(canvasWidth / 2 - tableWidth + ballRadius * 2, canvasWidth / 2 + tableWidth / 1.2);
        let posY = random(height / 2 - tableWidth / 2 + ballRadius * 4, canvasHeight / 2 + tableWidth / 2 - ballRadius * 4);
        Body.setPosition(redBalls[i], { x: posX, y: posY });
    }
}

// Function to place all balls at random positions
function allRandom() {
    for (let i = 0; i < redBalls.length; i++) {
        let posX = random(canvasWidth / 2 - tableWidth + ballRadius * 2, canvasWidth / 2 + tableWidth / 1.2);
        let posY = random(height / 2 - tableWidth / 2 + ballRadius * 4, canvasHeight / 2 + tableWidth / 2 - ballRadius * 4);
        Body.setPosition(redBalls[i], { x: posX, y: posY });
    }
    for (let color in coloredBalls) {
        let coloredBall = coloredBalls[color].body;
        let posXColored = random(canvasWidth / 2 - tableWidth + ballRadius * 2, canvasWidth / 2 + tableWidth / 2 - ballRadius);
        let posYColored = random(height / 2 - tableWidth / 2 + ballRadius * 4, canvasHeight / 2 + tableWidth / 2 - ballRadius * 4);
        Body.setPosition(coloredBall, { x: posXColored, y: posYColored });
    }

}

///// Extension mode function to place 6 red balls next to pockets
function placeByPockets() {
    // Remove all existing balls
    for (let i = 0; i < redBalls.length; i++) {
        World.remove(engine.world, redBalls[i]);
    }
    redBalls = [];

    // Define positions next to each pocket
    let ballPositions = [
        //mid
        { x: canvasWidth / 2 - 20, y: canvasHeight / 2 + tableWidth / 2 - 40 },
        { x: canvasWidth / 2 - 20, y: canvasHeight / 2 - tableWidth / 2 + 40 },
        //right
        { x: canvasWidth / 2 + tableLength / 2 - 50, y: canvasHeight / 2 + tableWidth / 2 - 40 },
        { x: canvasWidth / 2 + tableLength / 2 - 50, y: canvasHeight / 2 - tableWidth / 2 + 40 },
        //left
        { x: canvasWidth / 2 - tableLength / 2 + 20, y: canvasHeight / 2 + tableWidth / 2 - 40 },
        { x: canvasWidth / 2 - tableLength / 2 + 20, y: canvasHeight / 2 - tableWidth / 2 + 40 }
    ];

    for (var i = 0; i < 6; i++) {
        let ball = Bodies.circle(ballPositions[i].x + ballRadius * 1.5, ballPositions[i].y, ballRadius, { restitution: bounceVal, friction: 0.01 });
        redBalls.push(ball);
    }

    World.add(engine.world, redBalls);

    // Start the game timer
    gameStartTime = millis();
    gameOver = false;
}


// Function to display win message
function displayWinMessage() {
    strokeWeight(3);
    stroke(255);
    fill(0);
    textAlign(CENTER, CENTER);
    let timePassed = millis() - messageStartTime;

    if (timePassed < 2500) {
        textSize(24);
        text("You potted all red balls! Time to pot the colored balls.", canvasWidth / 2, canvasHeight / 2);
    } else if (coloredBallsLeft == 0) {
        textSize(35);
        text("Congratulations! You potted all the balls!", canvasWidth / 2, canvasHeight / 2);
        text("Press Esc to go back to Main Menu", canvasWidth / 2, canvasHeight / 2 + 50);
    }
}

// Function to check if all balls are potted
function allBallsPotted() {
    if (redBalls.length == 0) {
        if (!messageStartTime) {
            messageStartTime = millis();
        }
        displayWinMessage();
    }
}

//Mouse and Keyboard interaction functions
function mousePressed() {
    if (gameOver || coloredBallsLeft == 0) return; // Prevent interaction if game over or all balls potted
    if (!error && !positioningCue) {
        mouseIsPressed = true;
    }
}

function mouseReleased() {
    if (gameOver || coloredBallsLeft == 0) return;
    if (cueBody && cueBody.speed <= 0.1) {
        cueStickMoving = true; //cue stick can only move to hit cueball if cueball is almost stationary
    }
}

function mouseClicked(positioningCue) {
    //placing cue ball in D-zone
    if ((positioningCue && !error && cuePotted) || (!positioningCue && !menu)) {
        cue.generate(constrainedMouseX, constrainedMouseY);
        drawCueBall();
        cueStickMoving = false;
        cuePotted = false;
        positioningCue = true;
    }
}

function keyPressed() {
    if (key === 'Enter') {
        error = false;
    }

    if (key == '1' && menu) {
        mode = 1
        positioningCue = false;
    }

    if (key == '2' && menu) {
        mode = 2
        positioningCue = false;
    }
    if (key == '3' && menu) {
        mode = 3
        positioningCue = false;
    }
    if (key == '4' && menu) {
        mode = 4
        positioningCue = false;
    }
    if (keyCode === ESCAPE && !menu) {
        resetGame();// pressing escape resets the game and take the user to main menu
    }

}

// Function to reset the game state
function resetGame() {
    menu = true;
    mode = null;
    cuePotted = false;
    positioningCue = true;
    error = false;
    impactMessage = '';
    coloredBallsLeft = 6;
    messageStartTime = 0;
    gameOver = false;

    // Clear the physics world
    World.clear(engine.world);
    Engine.clear(engine);
    ballsInPocket = [];
    redBalls = [];
    pocketsArr = [];
    cushions = [];
    obstacles = []
    setCushionPos();
    setPocketPos();
    generateRedBalls();
    generateColoredBalls();
    cueStickDistance = 50;
    meterVal = 50;
}

// Function to display reset text 
function resetText() {
    strokeWeight(2);
    stroke(0);
    fill(255);
    textSize(16);
    textAlign(CENTER, CENTER);
    text("Press Esc button for Main Menu", canvasWidth / 8, canvasHeight / 15);
}

// Function to display the power meter
function powerMeter() {
    if (!menu) {
        let powerFill = map(meterVal, 0, 100, 0, 2);
        noStroke();
        rectMode(CORNER);
        fill(0, 0, 0, 50);
        rect(canvasWidth / 2 - 200, 570, 400, 15);
        rectMode(CORNER);
        let x = map(meterVal, 0, 100, 255, 0);//increasing redness of meter as meterVal increases
        fill(255, x, x);
        rect(canvasWidth / 2 - 200, 570, 200 * powerFill, 15);
        textSize(16);
        textAlign(CENTER, CENTER);
        strokeWeight(2);
        stroke(0);
        fill(255);
        text("Hitting Power: " + int(50 * powerFill) + "%", canvasWidth / 2, canvasHeight - 40);
    }
}

// Function to display the remaining game time in mode 4
function displayRemainingTime(time) {
    let minutes = floor(time / 60000);
    let seconds = floor((time % 60000) / 1000);
    let timeString = nf(minutes, 2) + ':' + nf(seconds, 2);

    strokeWeight(2);
    stroke(0);
    fill(255);
    textSize(20);
    textAlign(CENTER, CENTER);
    text("Time Remaining: " + timeString, canvasWidth / 1.2, canvasHeight / 15);
}

// Function to display Game over message in mode 4
function displayGameOver() {
    strokeWeight(1);
    stroke(0);
    fill(255);
    textSize(40);
    textAlign(CENTER, CENTER);
    text("Game Over: You failed to pot all balls in time", canvasWidth / 2, canvasHeight / 2 - 40);
    textSize(20);
    text("Press ESC to return to the main menu", canvasWidth / 2, canvasHeight / 2 + 10);
}

// Function to display error message
function printError() {
    strokeWeight(2);
    stroke(0);
    fill(255);
    textSize(20);
    textAlign(CENTER, CENTER);
    text("ERROR: You cannot pot two colored balls consecutively", canvasWidth / 2, canvasHeight / 2);
    text("Press Enter to continue", canvasWidth / 2, canvasHeight / 2 + 30);
}

// Function to draw vertices of a body
function drawVertices(vertices) {
    beginShape();
    for (let i = 0; i < vertices.length; i++) {
        vertex(vertices[i].x, vertices[i].y);
    }
    endShape(CLOSE);
}




