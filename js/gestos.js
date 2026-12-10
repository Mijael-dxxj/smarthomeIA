const videoElement = document.getElementsByClassName('input_video')[0];
const canvasElement = document.getElementsByClassName('output_canvas')[0];
const canvasCtx = canvasElement.getContext('2d');

export let gestures = {
    thumbsup: false,
    thumbsdown: false,
    openHand: false,
    fist: false,
    ok: false,
    atLeft: false,
    atRight: false,
    fingerCount: 0
}
function dist_(a, b) { return ((a.x - b.x) ** 2 + (a.y - b.y) ** 2) ** 0.5}
function dist3_(a, b) { return ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2) ** 0.5}

export function getGestures(hand){
    if (!hand || hand.length < 21) {
        return {
            thumbsup: false,
            thumbsdown: false,
            openHand: false,
            fist: false,
            ok: false,
            atLeft: false,
            atRight: false,
            fingerCount: 0
        }
    }
    const scale = Math.max(dist3_(hand[0], hand[9]), 0.001)
    const thumbCurl = dist3_(hand[4], hand[0]) / scale - dist3_(hand[2], hand[0]) / scale
    const indexCurl = dist3_(hand[8], hand[0]) / scale - dist3_(hand[5], hand[0]) / scale
    const middleCurl = dist3_(hand[12], hand[0]) / scale - dist3_(hand[9], hand[0]) / scale
    const ringCurl = dist3_(hand[16], hand[0]) / scale - dist3_(hand[13], hand[0]) / scale
    const pinkyCurl = dist3_(hand[20], hand[0]) / scale - dist3_(hand[17], hand[0]) / scale
    const pinch = dist3_(hand[4], hand[8]) / scale

    const tc = thumbCurl < 0.15
    const ic = indexCurl < 0.3
    const mc = middleCurl < 0.3
    const rc = ringCurl < 0.3
    const pc = pinkyCurl < 0.3

    return {
        thumbsup: !tc && ic && mc && rc && pc && hand[4].y < hand[0].y,
        thumbsdown: !tc && ic && mc && rc && pc && hand[4].y > hand[0].y,
        openHand: !tc && !ic && !mc && !rc && !pc,
        fist: tc && ic && mc && rc && pc,
        ok: pinch < 0.25 && !mc && !rc && !pc,
        fingerCount: [tc, ic, mc, rc, pc].filter(e => !e).length,
        atLeft: hand[0].x > 0.8,
        atRight: hand[0].x < 0.2
    }
}

export function onResults(results) {
    canvasCtx.save();
    canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);
    canvasCtx.drawImage(results.image, 0, 0, canvasElement.width, canvasElement.height);
    if (results.multiHandLandmarks) {
        if (results.multiHandLandmarks.length){
            let hand = results.multiHandLandmarks[0]
            gestures = getGestures(hand)
            //document.getElementById('logger').innerHTML = hand.map((l, i) => `<p>${i} = x: ${l.x.toFixed(4)}, y: ${l.y.toFixed(4)}, z:${l.z.toFixed(4)}</p>`).join(' ')

            // let scale = Math.max(dist3_(hand[0], hand[9]), 0.001)
            // let thumbCurl = dist3_(hand[4], hand[0]) / scale - dist3_(hand[2], hand[0]) / scale
            // let indexCurl = dist3_(hand[8], hand[0]) / scale - dist3_(hand[5], hand[0]) / scale
            // let middleCurl = dist3_(hand[12], hand[0]) / scale - dist3_(hand[9], hand[0]) / scale
            // let ringCurl = dist3_(hand[16], hand[0]) / scale - dist3_(hand[13], hand[0]) / scale
            // let pinkyCurl = dist3_(hand[20], hand[0]) / scale - dist3_(hand[17], hand[0]) / scale
            // let pinch = dist3_(hand[4], hand[8]) / scale

            // let tc = thumbCurl < 0.15
            // let ic = indexCurl < 0.3
            // let mc = middleCurl < 0.3
            // let rc = ringCurl < 0.3
            // let pc = pinkyCurl < 0.3

            // document.getElementById('curls').innerHTML = `
            //     <p>scale: ${scale.toFixed(4)}</p>
            //     <p>thumbCurl: ${thumbCurl.toFixed(4)}</p>
            //     <p>indexCurl: ${indexCurl.toFixed(4)}</p>
            //     <p>middleCurl: ${middleCurl.toFixed(4)}</p>
            //     <p>ringCurl: ${ringCurl.toFixed(4)}</p>
            //     <p>pinkyCurl: ${pinkyCurl.toFixed(4)}</p>
            //     <p>pinch: ${pinch.toFixed(4)}</p>
            //     <p>xRef: ${hand[0].x}</p>
            //     <p>yRef: ${hand[0].y}</p>
            // `

            // document.getElementById('gestures').innerHTML = `
            //     <p>thumbsup: ${!tc && ic && mc && rc && pc && hand[4].y < hand[0].y}</p>
            //     <p>thumbsdown: ${!tc && ic && mc && rc && pc && hand[4].y > hand[0].y}</p>
            //     <p>openHand: ${!tc && !ic && !mc && !rc && !pc}</p>
            //     <p>fist: ${tc && ic && mc && rc && pc}</p>
            //     <p>ok: ${pinch < 0.25 && !mc && !rc && !pc}</p>
            //     <p>n fingers: ${[tc, ic, mc, rc, pc].filter(e => !e).length}</p>
            //     <p>at left: ${hand[0].x > 0.8}</p>
            //     <p>at right: ${hand[0].x < 0.2}</p>
            // `
        } else { gestures = getGestures(null) }
        for (const landmarks of results.multiHandLandmarks) {
            drawConnectors(canvasCtx, landmarks, HAND_CONNECTIONS, {color: '#00FF00', lineWidth: 5});
            drawLandmarks(canvasCtx, landmarks, {color: '#FF0000', lineWidth: 2});
        }
    } else { gestures = getGestures(null) }
    canvasCtx.restore();
}

const hands = new Hands({locateFile: (file) => { return `./node_modules/@mediapipe/hands/${file}` }})
hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
})
hands.onResults(onResults)

const camera = new Camera(videoElement, {
    onFrame: async () => { await hands.send({image: videoElement}) },
    width: 512,
    height: 256
})
camera.start();