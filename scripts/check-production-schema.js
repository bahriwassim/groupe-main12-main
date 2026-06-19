
const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

// Load .env.local
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing env vars');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSchema() {
    console.log('--- Production Orders ---');
    const { data: po, error: poError } = await supabase
        .from('production_orders')
        .select('*')
        .limit(1);

    if (poError) {
        console.error('Error fetching production order:', poError);
    } else if (po && po.length > 0) {
        console.log(Object.keys(po[0]).join(', '));
    } else {
        console.log('No production orders found.');
    }

    console.log('\n--- Production Order Items ---');
    const { data: poi, error: poiError } = await supabase
        .from('production_order_items')
        .select('*')
        .limit(1);

    if (poiError) {
        console.error('Error fetching production order item:', poiError);
    } else if (poi && poi.length > 0) {
        console.log(Object.keys(poi[0]).join(', '));
    } else {
        console.log('No production order items found.');
    }

    console.log('\n--- Production Validations ---');
    const { data: pv, error: pvError } = await supabase
        .from('production_validations')
        .select('*')
        .limit(1);

    if (pvError) {
        console.error('Error fetching production validation:', pvError);
    } else if (pv && pv.length > 0) {
        console.log(Object.keys(pv[0]).join(', '));
    } else {
        console.log('No production validations found.');
    }
}

checkSchema();
