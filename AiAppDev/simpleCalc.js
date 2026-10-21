import React, { useState } from 'react';
import {
  View,              
  Text,            
  TextInput,        
  TouchableOpacity,   
  StyleSheet,        
} from 'react-native';

export default function App() {

  const [num1, setNum1] = useState('');
  const [num2, setNum2] = useState('');
  const [operator, setOperator] = useState('+');
  const [result, setResult] = useState('');
  const calculate = () => {

 
    const a = parseFloat(num1);
    const b = parseFloat(num2);
    if (isNaN(a) || isNaN(b)) {

      // Change the result state to an error message.
      setResult('Please enter both numbers');

      // return stops the function here.
      return;
    }

    let answer;

    switch (operator) {


      // If operator is '+'
      case '+':

        // Add the two numbers.
        answer = a + b;

        // break stops execution of this case.
        break;


      // If operator is '-'
      case '-':

        // Subtract b from a.
        answer = a - b;

        break;


      // If operator is '*'
      case '*':

        // Multiply a and b.
        answer = a * b;

        break;


      // If operator is '/'
      case '/':

        // Before division, check whether the second number is zero.
        if (b === 0) {

          // Division by zero is not allowed.
          setResult('Cannot divide by zero');

          // Stop the function.
          return;
        }

        // Divide a by b.
        answer = a / b;

        break;
    }


    setResult(answer.toString());
  };



  return (

    // View is similar to a container.
    // It groups and arranges other UI components.
    <View style={styles.container}>


      {/* Display the application title. */}
      <Text style={styles.title}>
        Simple Calculator
      </Text>


      {/* 
        TextInput creates a box where the user
        can enter the first number.
      */}
      <TextInput

        // Apply the "input" style defined below.
        style={styles.input}

        // Show this text when the input box is empty.
        placeholder="Enter first number"

        // numeric keyboard is displayed on the mobile device.
        keyboardType="numeric"

        // value connects the TextInput with the num1 state.
        value={num1}

        // onChangeText runs whenever the user types something.
        //
        // The text entered by the user is passed to setNum1().
        onChangeText={setNum1}
      />


      {/* TextInput for entering the second number. */}
      <TextInput

        // Apply the input style.
        style={styles.input}

        // Placeholder text.
        placeholder="Enter second number"

        // Display numeric keyboard.
        keyboardType="numeric"

        // Connect the input with num2 state.
        value={num2}

        // Update num2 whenever the user types.
        onChangeText={setNum2}
      />


      {/* Display a label above the operator buttons. */}
      <Text style={styles.label}>
        Choose Operator
      </Text>


      {/*
        View containing all four operator buttons.

        flexDirection: 'row' in the stylesheet makes
        the buttons appear horizontally.
      */}
      <View style={styles.operatorContainer}>


        {/*
          Button for addition.
        */}
        <TouchableOpacity

          // Apply button styling.
          style={styles.operatorButton}

          // When the button is pressed,
          // set the operator to '+'.
          onPress={() => setOperator('+')}
        >

          {/* Display + on the button. */}
          <Text style={styles.operatorText}>
            +
          </Text>

        </TouchableOpacity>


        {/*
          Button for subtraction.
        */}
        <TouchableOpacity

          // Apply button styling.
          style={styles.operatorButton}

          // Set operator to '-'
          // when the button is pressed.
          onPress={() => setOperator('-')}
        >

          {/* Display − on the button. */}
          <Text style={styles.operatorText}>
            −
          </Text>

        </TouchableOpacity>


        {/*
          Button for multiplication.
        */}
        <TouchableOpacity

          // Apply button styling.
          style={styles.operatorButton}

          // Set operator to '*'.
          onPress={() => setOperator('*')}
        >

          {/* Display multiplication symbol. */}
          <Text style={styles.operatorText}>
            ×
          </Text>

        </TouchableOpacity>


        {/*
          Button for division.
        */}
        <TouchableOpacity

          // Apply button styling.
          style={styles.operatorButton}

          // Set operator to '/'.
          onPress={() => setOperator('/')}
        >

          {/* Display division symbol. */}
          <Text style={styles.operatorText}>
            ÷
          </Text>

        </TouchableOpacity>

      </View>


      {/*
        Display which operator is currently selected.

        For example:

        Selected Operator: +
      */}
      <Text style={styles.selected}>

        {/* Text inside {} is JavaScript expression. */}
        Selected Operator: {operator}

      </Text>


      {/*
        Calculate button.

        TouchableOpacity makes this element clickable.
      */}
      <TouchableOpacity

        // Apply calculate button style.
        style={styles.calculateButton}

        // Call calculate() when the button is pressed.
        onPress={calculate}
      >

        {/* Text displayed inside the button. */}
        <Text style={styles.calculateText}>
          Calculate
        </Text>

      </TouchableOpacity>


      {/*
        Display the final result.

        {result} inserts the current value of
        the result state into the JSX.
      */}
      <Text style={styles.result}>

        Result: {result}

      </Text>


    </View>
  );
}


// StyleSheet.create() is used to define styles
// for different components in our application.
const styles = StyleSheet.create({


  // Style for the main View/container.
  container: {

    // flex: 1 makes the container occupy the
    // available screen space.
    flex: 1,

    // Centers the content vertically.
    justifyContent: 'center',

    // Adds 25 units of space around the content.
    padding: 25,

    // Sets the background color.
    backgroundColor: '#0c93b4',
  },


  // Style for the application title.
  title: {

    // Font size of the title.
    fontSize: 28,

    // Makes the text bold.
    fontWeight: 'bold',

    // Centers the text horizontally.
    textAlign: 'center',

    // Adds space below the title.
    marginBottom: 30,
  },


  // Style for both number input boxes.
  input: {

    // Background color of the input box.
    backgroundColor: 'white',

    // Creates a border around the input.
    borderWidth: 1,

    // Border color.
    borderColor: '#000000',

    // Rounds the corners.
    borderRadius: 8,

    // Space inside the input box.
    padding: 12,

    // Size of entered text.
    fontSize: 18,

    // Space below each input.
    marginBottom: 15,
  },


  // Style for "Choose Operator".
  label: {

    // Font size.
    fontSize: 18,

    // Make the label bold.
    fontWeight: 'bold',

    // Space above the label.
    marginTop: 10,

    // Space below the label.
    marginBottom: 10,
  },


  // Style for the container holding operator buttons.
  operatorContainer: {

    // Arrange children horizontally.
    //
    // Without this, the buttons would normally
    // be arranged vertically.
    flexDirection: 'row',

    // Put equal space between the buttons.
    justifyContent: 'space-between',
  },


  // Style for each operator button.
  operatorButton: {

    // Background color of the button.
    backgroundColor: '#ddd',

    // Space inside the button.
    padding: 15,

    // Width of the button.
    width: 60,

    // Center the button's text.
    alignItems: 'center',

    // Round the corners.
    borderRadius: 8,
  },


  // Style for +, -, × and ÷.
  operatorText: {

    // Make the operator symbols large.
    fontSize: 30,

    // Make them bold.
    fontWeight: 'condensedBold',
  },


  // Style for the selected operator text.
  selected: {

    // Font size.
    fontSize: 17,

    // Space above the text.
    marginTop: 15,

    // Center the text.
    textAlign: 'center',
  },


  // Style for Calculate button.
  calculateButton: {

    // Button background color.
    backgroundColor: '#ACE008',

    // Space inside the button.
    padding: 15,

    // Round the corners.
    borderRadius: 8,

    // Space above the button.
    marginTop: 20,

    // Center the content horizontally.
    alignItems: 'center',
  },


  // Style for "Calculate" text.
  calculateText: {

    // White text.
    color: 'white',

    // Text size.
    fontSize: 30,

    // Bold text.
    fontWeight: 'condensedBold',
  },


  // Style for the result.
  result: {

    // Make result text large.
    fontSize: 24,

    // Make result bold.
    fontWeight: 'bold',

    // Center the result.
    textAlign: 'center',

    // Space above the result.
    marginTop: 25,
  },

});