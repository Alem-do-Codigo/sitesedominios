import React from 'react';

// Renders the Post Title. 
// If 'post' prop is provided (frontend), uses it. 
// Else (editor), uses placeholder.
const DynamicPostTitle = ({ block, post }) => {
    const {
        textAlign = 'left',
        fontSize = '32px',
        fontWeight = 'bold',
        color = '#1e293b'
    } = block.styles || {};

    return (
        <h1 style={{ textAlign, fontSize, fontWeight, color, width: '100%' }}>
            {post ? post.title : 'Título do Post (Exemplo)'}
        </h1>
    );
};

export default DynamicPostTitle;
