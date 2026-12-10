const videoElement = document.createElement('video')

const defaultGestures = {
    thumbsup: false,
    thumbsdown: false,
    openHand: false,
    fist: false,
    ok: false,
    atLeft: false,
    atRight: false,
    fingerCount: 0
}
export let gestures = { ...defaultGestures }

function dist3_(a, b) { return ((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2) ** 0.5}

export function getGestures(hand){
    if (!hand || hand.length < 21) return { ...defaultGestures }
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

const hands = new Hands({locateFile: (file) => { return `./node_modules/@mediapipe/hands/${file}` }})
hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5
})
hands.onResults(results => {
    gestures = getGestures(results.multiHandLandmarks?.[0] ?? null)
})

const camera = new Camera(videoElement, {
    onFrame: async () => { await hands.send({image: videoElement}) },
    width: 512,
    height: 256
})
camera.start()