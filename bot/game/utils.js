function motivationToText(level) {
    switch (level) {
        case 1:
            return 'Very Bad';
        case 2:
            return 'Bad';
        case 3:
            return 'Normal';
        case 4:
            return 'Good';
        case 5:
            return 'Excellent';
        default:
            return 'Unknown';
    }
}

function distanceToLabel(distanceType) {
    switch (distanceType) {
        case 'sprint':
            return 'Sprint (short distance)';
        case 'mile':
            return 'Mile (short/medium)';
        case 'medium':
            return 'Medium distance';
        case 'long':
            return 'Long distance';
        default:
            return distanceType || 'Unknown';
    }
}

module.exports = {
    motivationToText,
    distanceToLabel,
};
