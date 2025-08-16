const fs = require('fs');
const csv = require('csv-parser');
const converter = require('json-2-csv');


const keys = {
    caseName: 'Наименование',
    precondition: 'Предусловия',
    steps: 'Шаги',
    expectedResult: 'Ожидаемый результат'
}

async function parseCsv(fileName) {
    const results = [];

    return new Promise((resolve) => {
        fs.createReadStream(fileName)
            .pipe(csv())
            .on('data', (data) => results.push(data))
            .on('end', () => {
                resolve(results);
            });
    });
}

function transformData(parsedCsv) {
    let row;
    let stepIndex = 0;

    const makeStep = (step) => step && `[step ${++stepIndex}] ${step}`;
    const makeExpectedResult = expectedResult => expectedResult && `Ожидаемый результат: ${expectedResult}`;

    return (parsedCsv ?? []).reduce((transformedData, currentRow, index) => {
        if (currentRow[keys.caseName]) {
            row && transformedData.push(row);
            row = {
                caseName: currentRow[keys.caseName],
                steps: [],
                // expectedResult: [],
                preconditions: [],
            };
            stepIndex = 0;

            return transformedData;
        }

        if (!row) {
            return transformedData;
        }

        if (currentRow[keys.precondition]) {
            row.preconditions.push(currentRow[keys.precondition]);
        }

        if (currentRow[keys.steps]) {
            row.steps.push(makeStep(currentRow[keys.steps]));
        }

        if (currentRow[keys.expectedResult]) {
            row.steps.push(makeExpectedResult(currentRow[keys.expectedResult]));
            // row.expectedResult.push(currentRow[keys.expectedResult]);
        }

        return transformedData;
    }, []);
}

function prepareDataForCsv(transformedData) {
    const prepareArray = (items) => items.join('\n')

    return transformedData.map(row => ({
        ...row,
        steps: prepareArray(row.steps),
        preconditions: prepareArray(row.preconditions),
        // expectedResult: prepareArray(row.expectedResult)
    }))
}

async function run() {
    const parsedCsv = await parseCsv('test-data.csv');
    const transformedData = transformData(parsedCsv);
    const preparedData = prepareDataForCsv(transformedData);
    const csv = converter.json2csv(preparedData);

    fs.writeFileSync(`test-cases-output-${new Date().toISOString()}.csv`, csv);
}

run();

