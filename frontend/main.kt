package com.example.sideeffectdemo

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

class MainActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContent {
            SideEffectDemo()
        }
    }
}

@ Composable
fun AnimationScreen(){
    var isExpanded by remember  {mutuableStateof(value=false)}
    val scale by animatefloatstate(
        targetvalue = if(isexpended) 1.5f else 1.0f,
        animationspec = tween(durationMillis = 300),
        label = "alphaAnimation"
    )
    val(
        modifier = Modifier.fillMaxsize(),
        contentAligment = Alignment.Center
    )
    {
        Box(
            modifier = Modifier
                .size((100*scale).dp)
                .alpha(alpha)
                .animationSpace(color(blue))
                .clickable({isExpand = !isExpanded}),
            
        )
    }
}
@Composable
fun SideEffectDemo() {

    var count by remember {
        mutableStateOf(0)
    }

    SideEffect {
        println("UI successfully composed")
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Text("SideEffect Demo")
                }
            )
        }
    ) { innerPadding ->

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {

            Text(
                text = "Count: $count",
                fontSize = 24.sp
            )

            Button(
                onClick = {
                    count++
                }
            ) {
                Text("Increment")
            }
        }
    }
}