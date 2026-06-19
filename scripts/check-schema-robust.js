
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

async function check() {
    // Fetch only one row to see columns
    const { data, error } = await supabase.from('products').select('*').limit(1);
    if (error) {
        console.error('Error:', error.message);
        return;
    }
    if (data && data.length > 0) {
        console.log('Columns found:', Object.keys(data[0]).join(', '));
    } else {
        console.log('No data found, cannot infer columns entirely without data.');
        // Try to insert a dummy to see if it fails? No.
    }
}

check();
