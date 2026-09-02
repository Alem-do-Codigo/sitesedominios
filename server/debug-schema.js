
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
const envLocalPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envLocalPath)) {
    const envConfig = dotenv.parse(fs.readFileSync(envLocalPath));
    for (const k in envConfig) {
        process.env[k] = envConfig[k];
    }
}

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing Supabase credentials');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function inspectSchema() {
    console.log('Inspecting templates table constraints...');

    // Attempting to insert a test popup template to trigger error and hopefully see constraint name in error message?
    // Actually, asking for constraints via RPC is better if possible, but let's try raw expected error.

    const { data, error } = await supabase
        .from('templates')
        .insert({
            project_id: '00000000-0000-0000-0000-000000000000',
            title: 'Test Popup Schema',
            type: 'popup',
            content: [],
            conditions: []
        })
        .select()
        .single();

    if (error) {
        console.error('Full Error Object:', JSON.stringify(error, null, 2));
    } else {
        console.log('Insert success?');
        await supabase.from('templates').delete().eq('id', data.id);
    }
}

inspectSchema();
